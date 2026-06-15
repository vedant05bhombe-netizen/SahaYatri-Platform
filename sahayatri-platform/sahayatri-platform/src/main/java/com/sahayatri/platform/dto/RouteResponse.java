package com.sahayatri.platform.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RouteResponse {

    private Long id;
    private String source;
    private String destination;
    private String routeName;
    private Integer estimatedTimeMinutes;
    private Double distanceKm;
    private boolean wheelchairAccessible;
    private boolean stepFree;
    private boolean womenSafeRoute;
    private boolean wellLit;
    private String transportMode;
}
