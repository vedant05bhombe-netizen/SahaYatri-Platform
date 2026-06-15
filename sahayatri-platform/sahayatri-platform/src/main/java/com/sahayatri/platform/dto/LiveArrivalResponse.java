package com.sahayatri.platform.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LiveArrivalResponse {

    private String stationName;
    private String transportMode;
    private String routeName;
    private Integer etaMinutes;
    private boolean wheelchairAccessible;
}
