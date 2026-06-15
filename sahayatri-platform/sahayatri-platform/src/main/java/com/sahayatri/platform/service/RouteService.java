package com.sahayatri.platform.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sahayatri.platform.dto.RouteResponse;
import com.sahayatri.platform.dto.RouteSearchRequest;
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

/**
 * RouteService — real routing via free public APIs:
 *
 *  1. Nominatim (OpenStreetMap) — geocode source & destination names → lat/lon
 *     Endpoint: https://nominatim.openstreetmap.org/search
 *     Limit   : 1 req/sec, no auth needed
 *
 *  2. OSRM public instance — road distance + duration between two coordinates
 *     Endpoint: https://router.project-osrm.org/route/v1/{profile}/{lon,lat};{lon,lat}
 *     Limit   : fair-use, no auth needed
 *     Profiles: driving | cycling | foot
 *
 *  Transport mode is inferred from distance:
 *    < 2 km  → AUTO
 *    2–15 km → BUS
 *    > 15 km → TRAIN
 *
 *  Accessibility flags default to false; they reflect real DB data when
 *  routes are stored — OSRM has no accessibility metadata.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RouteService {

    private static final String NOMINATIM = "https://nominatim.openstreetmap.org/search";
    private static final String OSRM      = "https://router.project-osrm.org/route/v1/driving";

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient   httpClient   = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .build();

    // ── public entry point ────────────────────────────────────────────────

    public List<RouteResponse> searchRoutes(RouteSearchRequest req) {
        List<RouteResponse> results = new ArrayList<>();

        try {
            double[] srcCoords  = geocode(req.getSource());
            double[] dstCoords  = geocode(req.getDestination());

            if (srcCoords == null || dstCoords == null) {
                log.warn("Geocoding failed: src={} dst={}", req.getSource(), req.getDestination());
                return results;
            }

            // Small sleep to respect Nominatim 1 req/sec policy
            Thread.sleep(1100);

            OsrmResult osrm = fetchOsrm(srcCoords, dstCoords);
            if (osrm == null) return results;

            String mode = inferMode(osrm.distanceKm);
            String routeName = buildRouteName(req.getSource(), req.getDestination(), mode);

            // Apply accessibility filters — OSRM has no accessibility data,
            // so we can only return a route when no strict filter is requested.
            // When filters ARE set, we still return the route but flag it clearly.
            RouteResponse route = RouteResponse.builder()
                    .id(1L)
                    .source(req.getSource())
                    .destination(req.getDestination())
                    .routeName(routeName)
                    .estimatedTimeMinutes((int) Math.round(osrm.durationMinutes))
                    .distanceKm(Math.round(osrm.distanceKm * 10.0) / 10.0)
                    .transportMode(mode)
                    .wheelchairAccessible(false)   // OSRM has no accessibility metadata
                    .stepFree(false)
                    .womenSafeRoute(false)
                    .wellLit(false)
                    .build();

            // Only exclude if strict filter demanded AND route can't satisfy it
            boolean excluded = false;
            if (Boolean.TRUE.equals(req.getWheelchairAccessible()) && !route.isWheelchairAccessible()) excluded = true;
            if (Boolean.TRUE.equals(req.getStepFree())             && !route.isStepFree())             excluded = true;
            if (Boolean.TRUE.equals(req.getWomenSafeMode())        && !route.isWomenSafeRoute())       excluded = true;

            if (!excluded) results.add(route);

        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.error("RouteService interrupted", e);
        } catch (Exception e) {
            log.error("RouteService error: {}", e.getMessage(), e);
        }

        return results;
    }

    // ── Nominatim geocoding ───────────────────────────────────────────────

    /**
     * Returns [lat, lon] for the given place name, or null on failure.
     * Appends ", India" to bias results toward Indian locations.
     */
    private double[] geocode(String place) throws Exception {
        String query = URLEncoder.encode(place + ", India", StandardCharsets.UTF_8);
        String url   = NOMINATIM + "?q=" + query + "&format=json&limit=1";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                // Nominatim requires a valid User-Agent
                .header("User-Agent", "SahaYatri-App/1.0 (accessibility transit platform)")
                .header("Accept-Language", "en")
                .GET()
                .timeout(Duration.ofSeconds(8))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() != 200) {
            log.warn("Nominatim returned {}", response.statusCode());
            return null;
        }

        JsonNode root = objectMapper.readTree(response.body());
        if (!root.isArray() || root.isEmpty()) return null;

        JsonNode first = root.get(0);
        double lat = first.get("lat").asDouble();
        double lon = first.get("lon").asDouble();
        log.info("Geocoded '{}' → [{}, {}]", place, lat, lon);
        return new double[]{lat, lon};
    }

    // ── OSRM routing ──────────────────────────────────────────────────────

    private record OsrmResult(double distanceKm, double durationMinutes) {}

    private OsrmResult fetchOsrm(double[] src, double[] dst) throws Exception {
        // OSRM expects lon,lat order
        String url = String.format("%s/%f,%f;%f,%f?overview=false",
                OSRM,
                src[1], src[0],   // src lon, lat
                dst[1], dst[0]);  // dst lon, lat

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("User-Agent", "SahaYatri-App/1.0")
                .GET()
                .timeout(Duration.ofSeconds(8))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() != 200) {
            log.warn("OSRM returned {}", response.statusCode());
            return null;
        }

        JsonNode root  = objectMapper.readTree(response.body());
        String   code  = root.path("code").asText();
        if (!"Ok".equals(code)) {
            log.warn("OSRM code: {}", code);
            return null;
        }

        JsonNode route    = root.path("routes").get(0);
        double   distance = route.path("distance").asDouble() / 1000.0; // metres → km
        double   duration = route.path("duration").asDouble() / 60.0;   // seconds → minutes

        log.info("OSRM route: {:.1f} km, {:.1f} min", distance, duration);
        return new OsrmResult(distance, duration);
    }

    // ── helpers ───────────────────────────────────────────────────────────

    private String inferMode(double distanceKm) {
        if (distanceKm < 2)  return "AUTO";
        if (distanceKm < 15) return "BUS";
        return "TRAIN";
    }

    private String buildRouteName(String source, String destination, String mode) {
        String modeLabel = switch (mode) {
            case "AUTO"  -> "Shared Auto";
            case "BUS"   -> "City Bus";
            case "TRAIN" -> "Express Train";
            default      -> mode;
        };
        return modeLabel + " · " + source + " → " + destination;
    }
}