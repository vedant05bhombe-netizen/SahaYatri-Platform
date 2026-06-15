package com.sahayatri.platform.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StopAlertResponse {

    private String stationName;
    private String alertType; // e.g. DELAY, PLATFORM_CHANGE, SERVICE_DISRUPTION
    private String message;
    private String severity; // e.g. LOW, MEDIUM, HIGH
}
