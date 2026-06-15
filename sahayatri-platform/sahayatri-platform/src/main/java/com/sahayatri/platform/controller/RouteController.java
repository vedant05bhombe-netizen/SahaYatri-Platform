package com.sahayatri.platform.controller;

import com.sahayatri.platform.dto.RouteResponse;
import com.sahayatri.platform.dto.RouteSearchRequest;
import com.sahayatri.platform.service.RouteService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/routes")
@RequiredArgsConstructor
public class RouteController {

    private final RouteService routeService;

    @GetMapping("/search")
    public ResponseEntity<List<RouteResponse>> searchRoutes(
            @RequestParam String source,
            @RequestParam String destination,
            @RequestParam(required = false) Boolean wheelchairAccessible,
            @RequestParam(required = false) Boolean stepFree,
            @RequestParam(required = false) Boolean womenSafeMode) {

        RouteSearchRequest searchRequest = RouteSearchRequest.builder()
                .source(source)
                .destination(destination)
                .wheelchairAccessible(wheelchairAccessible)
                .stepFree(stepFree)
                .womenSafeMode(womenSafeMode)
                .build();

        List<RouteResponse> routes = routeService.searchRoutes(searchRequest);
        return ResponseEntity.ok(routes);
    }
}
