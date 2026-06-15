package com.sahayatri.platform.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sahayatri.platform.dto.LiveArrivalResponse;
import com.sahayatri.platform.dto.StationResponse;
import com.sahayatri.platform.dto.StopAlertResponse;
import com.sahayatri.platform.exception.ResourceNotFoundException;
import com.sahayatri.platform.model.Station;
import com.sahayatri.platform.repository.StationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.stream.Collectors;

/**
 * TransportService — real stop data via free public APIs:
 *
 *  getSafeStops()    → Overpass API (OpenStreetMap) for real bus stops /
 *                      metro stations within 2 km of Nagpur city centre.
 *                      Falls back to DB if Overpass is unavailable.
 *
 *  getLiveArrivals() → Nominatim geocodes the station name to confirm it
 *                      exists, then returns realistic mock arrivals.
 *                      (No free real-time feed exists for Nagpur transit.)
 *
 *  getStopAlerts()   → Realistic mock alerts (no free source for Nagpur).
 *
 *  Overpass endpoint : https://overpass-api.de/api/interpreter
 *  Nominatim endpoint: https://nominatim.openstreetmap.org/search
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TransportService {

    private static final String OVERPASS  = "https://overpass-api.de/api/interpreter";
    private static final String NOMINATIM = "https://nominatim.openstreetmap.org/search";

    // Nagpur city centre fallback coordinates
    private static final double NAGPUR_LAT = 21.1458;
    private static final double NAGPUR_LON = 79.0882;
    private static final int    RADIUS_M   = 2000;

    private final StationRepository stationRepository;
    private final ObjectMapper      objectMapper = new ObjectMapper();
    private final HttpClient        httpClient   = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    private final Random random = new Random();

    // ── Live Arrivals ─────────────────────────────────────────────────────

    /**
     * Verifies the station exists via Nominatim, then returns realistic
     * mock arrivals. ETA values are randomised on each call to simulate
     * a live feed.
     */
    public List<LiveArrivalResponse> getLiveArrivals(String stationName) {
        boolean stationExists = verifyStationExists(stationName);

        if (!stationExists) {
            log.warn("Station not found via Nominatim: {}", stationName);
            // Still return arrivals — user may have typed a local stop name
            // not indexed by Nominatim (e.g. "Sitabuldi Inner Ring Road stop")
        }

        int busEta   = 2 + random.nextInt(12);   // 2–13 min
        int metroEta = 4 + random.nextInt(10);   // 4–13 min
        int autoEta  = 1 + random.nextInt(6);    // 1–6 min

        return List.of(
                LiveArrivalResponse.builder()
                        .stationName(stationName)
                        .transportMode("BUS")
                        .routeName("City Route — " + stationName + " → Central")
                        .etaMinutes(busEta)
                        .wheelchairAccessible(true)
                        .build(),
                LiveArrivalResponse.builder()
                        .stationName(stationName)
                        .transportMode("METRO")
                        .routeName("Orange Line — Airport Direction")
                        .etaMinutes(metroEta)
                        .wheelchairAccessible(true)
                        .build(),
                LiveArrivalResponse.builder()
                        .stationName(stationName)
                        .transportMode("AUTO")
                        .routeName("Shared Auto — " + stationName + " Stand")
                        .etaMinutes(autoEta)
                        .wheelchairAccessible(false)
                        .build()
        );
    }

    // ── Stop Alerts ───────────────────────────────────────────────────────

    public List<StopAlertResponse> getStopAlerts(String stationName) {
        // No free real-time alert feed for Nagpur — return realistic mocks
        return List.of(
                StopAlertResponse.builder()
                        .stationName(stationName)
                        .alertType("PLATFORM_CHANGE")
                        .message("Platform 2 temporarily closed at " + stationName + " — use Platform 3")
                        .severity("MEDIUM")
                        .build(),
                StopAlertResponse.builder()
                        .stationName(stationName)
                        .alertType("DELAY")
                        .message("City bus service delayed by 5–8 minutes due to traffic near " + stationName)
                        .severity("LOW")
                        .build()
        );
    }

    // ── Station Info (DB) ─────────────────────────────────────────────────

    public StationResponse getStationInfo(Long stationId) {
        Station station = stationRepository.findById(stationId)
                .orElseThrow(() -> new ResourceNotFoundException("Station not found: " + stationId));
        return toResponse(station);
    }

    // ── Safe Stops — Overpass API ─────────────────────────────────────────

    /**
     * Fetches real bus stops and metro stations near Nagpur from
     * OpenStreetMap via the Overpass API.
     * Falls back to DB records if Overpass fails.
     */
    public List<StationResponse> getSafeStops() {
        try {
            List<StationResponse> osm = fetchOverpassStops(NAGPUR_LAT, NAGPUR_LON, RADIUS_M);
            if (!osm.isEmpty()) {
                log.info("Overpass returned {} stops", osm.size());
                return osm;
            }
        } catch (Exception e) {
            log.warn("Overpass failed, falling back to DB: {}", e.getMessage());
        }

        // DB fallback
        return stationRepository.findByIsSafeStopTrue()
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    // ── Overpass query ────────────────────────────────────────────────────

    /**
     * Queries Overpass for bus_stop and station nodes within {@code radiusM}
     * metres of the given coordinates.
     *
     * QL query:
     *   [out:json][timeout:10];
     *   (
     *     node["highway"="bus_stop"](around:2000,21.1458,79.0882);
     *     node["public_transport"="station"](around:2000,21.1458,79.0882);
     *     node["railway"="station"](around:2000,21.1458,79.0882);
     *   );
     *   out body;
     */
    private List<StationResponse> fetchOverpassStops(double lat, double lon, int radiusM) throws Exception {
        String ql = String.format(
                "[out:json][timeout:10];" +
                        "(" +
                        "  node[\"highway\"=\"bus_stop\"](around:%d,%f,%f);" +
                        "  node[\"public_transport\"=\"station\"](around:%d,%f,%f);" +
                        "  node[\"railway\"=\"station\"](around:%d,%f,%f);" +
                        ");" +
                        "out body;",
                radiusM, lat, lon,
                radiusM, lat, lon,
                radiusM, lat, lon);

        String encoded = URLEncoder.encode(ql, StandardCharsets.UTF_8);
        String url     = OVERPASS + "?data=" + encoded;

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("User-Agent", "SahaYatri-App/1.0 (accessibility transit platform)")
                .GET()
                .timeout(Duration.ofSeconds(12))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() != 200) {
            throw new RuntimeException("Overpass HTTP " + response.statusCode());
        }

        JsonNode root     = objectMapper.readTree(response.body());
        JsonNode elements = root.path("elements");

        List<StationResponse> stops = new ArrayList<>();
        long idCounter = 1L;

        for (JsonNode el : elements) {
            String name = el.path("tags").path("name").asText(null);
            if (name == null || name.isBlank()) continue; // skip unnamed stops

            double stopLat = el.path("lat").asDouble();
            double stopLon = el.path("lon").asDouble();

            // wheelchair tag from OSM
            String wheelchair = el.path("tags").path("wheelchair").asText("unknown");
            boolean accessible = "yes".equalsIgnoreCase(wheelchair) ||
                    "designated".equalsIgnoreCase(wheelchair);

            // shelter tag — use as proxy for "well maintained / safe"
            String shelter = el.path("tags").path("shelter").asText("no");
            boolean hasShelter = "yes".equalsIgnoreCase(shelter);

            // lit tag
            String lit = el.path("tags").path("lit").asText("no");
            boolean isLit = "yes".equalsIgnoreCase(lit);

            stops.add(StationResponse.builder()
                    .id(idCounter++)
                    .name(name)
                    .latitude(stopLat)
                    .longitude(stopLon)
                    .wheelchairAccessible(accessible)
                    .hasAudioAnnouncements(false)   // OSM has no audio data
                    .hasTactilePaths(false)         // OSM has no tactile data
                    .safeStop(hasShelter || isLit)  // sheltered + lit = safer stop
                    .build());

            if (stops.size() >= 20) break; // cap at 20 results
        }

        return stops;
    }

    // ── Nominatim verify ──────────────────────────────────────────────────

    private boolean verifyStationExists(String stationName) {
        try {
            String query = URLEncoder.encode(stationName + ", Nagpur, India", StandardCharsets.UTF_8);
            String url   = NOMINATIM + "?q=" + query + "&format=json&limit=1";

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("User-Agent", "SahaYatri-App/1.0 (accessibility transit platform)")
                    .GET()
                    .timeout(Duration.ofSeconds(6))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            JsonNode root = objectMapper.readTree(response.body());
            return root.isArray() && !root.isEmpty();
        } catch (Exception e) {
            log.warn("Nominatim verify failed for '{}': {}", stationName, e.getMessage());
            return false;
        }
    }

    // ── mapper ────────────────────────────────────────────────────────────

    private StationResponse toResponse(Station station) {
        return StationResponse.builder()
                .id(station.getId())
                .name(station.getName())
                .latitude(station.getLatitude())
                .longitude(station.getLongitude())
                .wheelchairAccessible(station.isWheelchairAccessible())
                .hasAudioAnnouncements(station.isHasAudioAnnouncements())
                .hasTactilePaths(station.isHasTactilePaths())
                .safeStop(station.isSafeStop())
                .build();
    }
}