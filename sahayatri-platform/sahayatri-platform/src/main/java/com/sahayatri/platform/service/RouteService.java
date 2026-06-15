package com.sahayatri.platform.service;

import com.sahayatri.platform.dto.RouteResponse;
import com.sahayatri.platform.dto.RouteSearchRequest;
import com.sahayatri.platform.model.Route;
import com.sahayatri.platform.repository.RouteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RouteService {

    private final RouteRepository routeRepository;

    public List<RouteResponse> searchRoutes(RouteSearchRequest searchRequest) {
        List<Route> routes = routeRepository
                .findBySourceContainingIgnoreCaseAndDestinationContainingIgnoreCase(
                        searchRequest.getSource(), searchRequest.getDestination());

        return routes.stream()
                .filter(route -> matchesFilters(route, searchRequest))
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    private boolean matchesFilters(Route route, RouteSearchRequest searchRequest) {
        if (Boolean.TRUE.equals(searchRequest.getWheelchairAccessible()) && !route.isWheelchairAccessible()) {
            return false;
        }
        if (Boolean.TRUE.equals(searchRequest.getStepFree()) && !route.isStepFree()) {
            return false;
        }
        if (Boolean.TRUE.equals(searchRequest.getWomenSafeMode()) && !route.isWomenSafeRoute()) {
            return false;
        }
        return true;
    }

    private RouteResponse toResponse(Route route) {
        return RouteResponse.builder()
                .id(route.getId())
                .source(route.getSource())
                .destination(route.getDestination())
                .routeName(route.getRouteName())
                .estimatedTimeMinutes(route.getEstimatedTimeMinutes())
                .distanceKm(route.getDistanceKm())
                .wheelchairAccessible(route.isWheelchairAccessible())
                .stepFree(route.isStepFree())
                .womenSafeRoute(route.isWomenSafeRoute())
                .wellLit(route.isWellLit())
                .transportMode(route.getTransportMode())
                .build();
    }
}
