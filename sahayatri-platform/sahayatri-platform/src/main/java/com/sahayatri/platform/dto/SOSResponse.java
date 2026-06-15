package com.sahayatri.platform.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SOSResponse {

    private Long alertId;
    private Long userId;
    private Double latitude;
    private Double longitude;
    private LocalDateTime triggeredAt;
    private String status;
    private String trustedContactNotified;
    private String notificationStatus;
    private String message;
}
