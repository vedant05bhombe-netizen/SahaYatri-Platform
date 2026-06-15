package com.sahayatri.platform.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Bound from query parameters on GET /routes/search
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RouteSearchRequest {

    private String source;
    private String destination;

    // Optional filters
    private Boolean wheelchairAccessible;
    private Boolean stepFree;
    private Boolean womenSafeMode;
}
