package com.sahayatri.platform.service;

import com.sahayatri.platform.dto.AccessibilityFeaturesResponse;
import com.sahayatri.platform.model.Role;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AccessibilityService {

    public AccessibilityFeaturesResponse getFeaturesForRole(Role role) {
        Map<String, Object> features = new LinkedHashMap<>();
        List<String> quickTemplates = null;

        switch (role) {
            case BLIND -> {
                features.put("voiceNavigationEnabled", true);
                features.put("voiceRouteInstructionsEnabled", true);
                features.put("screenReaderOptimized", true);
                features.put("highContrastEnabled", true);
            }
            case DEAF -> {
                features.put("vibrationAlertsEnabled", true);
                features.put("flashAlertEnabled", true);
                features.put("visualStopAnnouncements", true);
            }
            case MUTE -> {
                features.put("quickCommunicationEnabled", true);
                quickTemplates = List.of(
                        "I need help, please.",
                        "I cannot speak. Please read this message.",
                        "Please call my emergency contact.",
                        "I need to get off at the next stop.",
                        "Thank you for your help."
                );
            }
            case PHYSICAL -> {
                features.put("wheelchairRouteFilteringEnabled", true);
                features.put("stepFreeRoutePreferred", true);
                features.put("priorityBoardingAlerts", true);
            }
            case WOMEN_SAFETY -> {
                features.put("routeDeviationDetectionEnabled", true);
                features.put("safeStopFinderEnabled", true);
                features.put("liveLocationSharingEnabled", true);
                features.put("sosQuickAccessEnabled", true);
            }
            default -> { /* no extra features */ }
        }

        return AccessibilityFeaturesResponse.builder()
                .role(role)
                .features(features)
                .quickTemplates(quickTemplates)
                .build();
    }
}
