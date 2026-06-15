package com.sahayatri.platform.service;

import com.sahayatri.platform.dto.UserProfileResponse;
import com.sahayatri.platform.exception.ResourceNotFoundException;
import com.sahayatri.platform.model.User;
import com.sahayatri.platform.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    public UserProfileResponse getProfileByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        return UserProfileResponse.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole())
                .trustedContact(user.getTrustedContact())
                .phone(user.getPhone())
                .createdAt(user.getCreatedAt())
                .build();
    }
}
