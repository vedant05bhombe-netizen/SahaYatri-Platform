package com.sahayatri.platform.controller;

import com.sahayatri.platform.dto.LiveArrivalResponse;
import com.sahayatri.platform.dto.StationResponse;
import com.sahayatri.platform.dto.StopAlertResponse;
import com.sahayatri.platform.service.TransportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Live transport information endpoints. Arrival times and alerts are
 * mock implementations as permitted by the project spec.
 */
@RestController
@RequestMapping("/transport")
@RequiredArgsConstructor
public class TransportController {

    private final TransportService transportService;

    @GetMapping("/arrivals")
    public ResponseEntity<List<LiveArrivalResponse>> getLiveArrivals(@RequestParam String station) {
        return ResponseEntity.ok(transportService.getLiveArrivals(station));
    }

    @GetMapping("/alerts")
    public ResponseEntity<List<StopAlertResponse>> getStopAlerts(@RequestParam String station) {
        return ResponseEntity.ok(transportService.getStopAlerts(station));
    }

    @GetMapping("/stations/{id}")
    public ResponseEntity<StationResponse> getStationInfo(@PathVariable Long id) {
        return ResponseEntity.ok(transportService.getStationInfo(id));
    }

    @GetMapping("/stations/safe-stops")
    public ResponseEntity<List<StationResponse>> getSafeStops() {
        return ResponseEntity.ok(transportService.getSafeStops());
    }
}
