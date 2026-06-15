package com.sahayatri.platform.dto;

import com.sahayatri.platform.model.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AccessibilityFeaturesResponse {

    private Role role;

    /**
     * Flexible map of feature flags / values specific to the role.
     * e.g. {"voiceNavigationEnabled": true, "voiceRouteInstructions": true}
     */
    private Map<String, Object> features;

    /**
     * For roles like MUTE that need quick communication templates.
     */
    private List<String> quickTemplates;
}
