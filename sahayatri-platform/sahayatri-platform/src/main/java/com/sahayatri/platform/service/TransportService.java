package com.sahayatri.platform.service;

import com.sahayatri.platform.dto.LiveArrivalResponse;
import com.sahayatri.platform.dto.StationResponse;
import com.sahayatri.platform.dto.StopAlertResponse;
import com.sahayatri.platform.exception.ResourceNotFoundException;
import com.sahayatri.platform.model.Station;
import com.sahayatri.platform.repository.StationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Provides live transport information. Arrival times and stop alerts are
 * mocked here; in production these would be sourced from a real-time
 * transit feed (e.g. GTFS-RT) integration.
 */
@Service
@RequiredArgsConstructor
public class TransportService {

    private final StationRepository stationRepository;

    public List<LiveArrivalResponse> getLiveArrivals(String stationName) {
        return List.of(
                LiveArrivalResponse.builder()
                        .stationName(stationName)
                        .transportMode("BUS")
                        .routeName("Route 24 - City Center")
                        .etaMinutes(4)
                        .wheelchairAccessible(true)
                        .build(),
                LiveArrivalResponse.builder()
                        .stationName(stationName)
                        .transportMode("METRO")
                        .routeName("Blue Line - Airport")
                        .etaMinutes(9)
                        .wheelchairAccessible(true)
                        .build(),
                LiveArrivalResponse.builder()
                        .stationName(stationName)
                        .transportMode("AUTO")
                        .routeName("Shared Auto Stand")
                        .etaMinutes(2)
                        .wheelchairAccessible(false)
                        .build()
        );
    }

    public List<StopAlertResponse> getStopAlerts(String stationName) {
        return List.of(
                StopAlertResponse.builder()
                        .stationName(stationName)
                        .alertType("PLATFORM_CHANGE")
                        .message("Platform changed from 2 to 4 for Blue Line - Airport")
                        .severity("MEDIUM")
                        .build(),
                StopAlertResponse.builder()
                        .stationName(stationName)
                        .alertType("DELAY")
                        .message("Route 24 - City Center delayed by approximately 5 minutes")
                        .severity("LOW")
                        .build()
        );
    }

    public StationResponse getStationInfo(Long stationId) {
        Station station = stationRepository.findById(stationId)
                .orElseThrow(() -> new ResourceNotFoundException("Station not found with id: " + stationId));

        return toResponse(station);
    }

    public List<StationResponse> getSafeStops() {
        return stationRepository.findByIsSafeStopTrue().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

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
