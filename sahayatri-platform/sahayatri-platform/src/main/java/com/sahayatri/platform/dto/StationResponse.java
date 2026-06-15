package com.sahayatri.platform.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StationResponse {

    private Long id;
    private String name;
    private Double latitude;
    private Double longitude;
    private boolean wheelchairAccessible;
    private boolean hasAudioAnnouncements;
    private boolean hasTactilePaths;
    private boolean safeStop;
}
