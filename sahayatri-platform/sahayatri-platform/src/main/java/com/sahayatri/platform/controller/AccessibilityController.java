package com.sahayatri.platform.controller;

import com.sahayatri.platform.dto.AccessibilityFeaturesResponse;
import com.sahayatri.platform.model.Role;
import com.sahayatri.platform.service.AccessibilityService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/features")
@RequiredArgsConstructor
public class AccessibilityController {

    private final AccessibilityService accessibilityService;

    @GetMapping("/{role}")
    public ResponseEntity<AccessibilityFeaturesResponse> getFeatures(@PathVariable String role) {
        Role parsedRole = Role.valueOf(role.toUpperCase());
        AccessibilityFeaturesResponse response = accessibilityService.getFeaturesForRole(parsedRole);
        return ResponseEntity.ok(response);
    }
}
