package com.sahayatri.platform.service;

import com.sahayatri.platform.dto.SOSRequest;
import com.sahayatri.platform.dto.SOSResponse;
import com.sahayatri.platform.exception.ResourceNotFoundException;
import com.sahayatri.platform.model.SOSAlert;
import com.sahayatri.platform.model.User;
import com.sahayatri.platform.repository.SOSAlertRepository;
import com.sahayatri.platform.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class SOSService {

    private final SOSAlertRepository sosAlertRepository;
    private final UserRepository userRepository;

    @Transactional
    public SOSResponse triggerSOS(String email, SOSRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        SOSAlert alert = SOSAlert.builder()
                .user(user)
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .triggeredAt(LocalDateTime.now())
                .message(request.getMessage())
                .trustedContactNotified(user.getTrustedContact())
                .status("ACTIVE")
                .build();

        SOSAlert saved = sosAlertRepository.save(alert);

        // Mock notification to trusted contact
        String notificationStatus = sendMockNotification(user, saved);

        return SOSResponse.builder()
                .alertId(saved.getId())
                .userId(user.getId())
                .latitude(saved.getLatitude())
                .longitude(saved.getLongitude())
                .triggeredAt(saved.getTriggeredAt())
                .status(saved.getStatus())
                .trustedContactNotified(saved.getTrustedContactNotified())
                .notificationStatus(notificationStatus)
                .message(saved.getMessage())
                .build();
    }

    /**
     * Mock implementation of sending an SOS alert to a trusted contact.
     * In production this would integrate with an SMS/push notification provider.
     */
    private String sendMockNotification(User user, SOSAlert alert) {
        if (user.getTrustedContact() == null || user.getTrustedContact().isBlank()) {
            return "NO_TRUSTED_CONTACT_CONFIGURED";
        }
        // Simulated send - replace with real SMS/push integration (e.g. Twilio, Firebase)
        return "SENT_TO_" + user.getTrustedContact();
    }
}
