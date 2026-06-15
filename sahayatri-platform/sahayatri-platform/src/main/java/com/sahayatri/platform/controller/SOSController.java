package com.sahayatri.platform.controller;

import com.sahayatri.platform.dto.SOSRequest;
import com.sahayatri.platform.dto.SOSResponse;
import com.sahayatri.platform.service.SOSService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/sos")
@RequiredArgsConstructor
public class SOSController {

    private final SOSService sosService;

    @PostMapping("/trigger")
    public ResponseEntity<SOSResponse> triggerSOS(@Valid @RequestBody SOSRequest request,
                                                    Authentication authentication) {
        String email = authentication.getName();
        SOSResponse response = sosService.triggerSOS(email, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
