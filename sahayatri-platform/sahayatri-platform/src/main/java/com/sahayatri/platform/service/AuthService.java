package com.sahayatri.platform.service;

import com.sahayatri.platform.dto.AuthResponse;
import com.sahayatri.platform.dto.LoginRequest;
import com.sahayatri.platform.dto.RegisterRequest;
import com.sahayatri.platform.exception.DuplicateResourceException;
import com.sahayatri.platform.exception.InvalidCredentialsException;
import com.sahayatri.platform.model.Preferences;
import com.sahayatri.platform.model.User;
import com.sahayatri.platform.repository.PreferencesRepository;
import com.sahayatri.platform.repository.UserRepository;
import com.sahayatri.platform.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PreferencesRepository preferencesRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("A user with this email already exists");
        }

        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole())
                .trustedContact(request.getTrustedContact())
                .phone(request.getPhone())
                .build();

        User savedUser = userRepository.save(user);

        // Create default preferences based on role
        Preferences preferences = buildDefaultPreferences(savedUser);
        preferencesRepository.save(preferences);

        String token = generateAndStoreToken(savedUser);

        return AuthResponse.builder()
                .userId(savedUser.getId())
                .name(savedUser.getName())
                .email(savedUser.getEmail())
                .role(savedUser.getRole())
                .token(token)
                .tokenType("Bearer")
                .build();
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new InvalidCredentialsException("Invalid email or password");
        }

        String token = generateAndStoreToken(user);

        return AuthResponse.builder()
                .userId(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole())
                .token(token)
                .tokenType("Bearer")
                .build();
    }

    /**
     * Generates a fresh JWT and stores it as the user's single active session token,
     * invalidating any previously issued token.
     */
    private String generateAndStoreToken(User user) {
        UserDetails userDetails = new org.springframework.security.core.userdetails.User(
                user.getEmail(),
                user.getPassword(),
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))
        );

        String token = jwtUtil.generateToken(userDetails, user.getId(), user.getRole().name());
        user.setActiveToken(token);
        userRepository.save(user);
        return token;
    }

    private Preferences buildDefaultPreferences(User user) {
        Preferences.PreferencesBuilder builder = Preferences.builder()
                .user(user)
                .voiceSpeed(1.0)
                .language("en")
                .vibrationAlertsEnabled(false)
                .flashAlertsEnabled(false)
                .voiceNavigationEnabled(false)
                .highContrastEnabled(false);

        switch (user.getRole()) {
            case BLIND -> builder.voiceNavigationEnabled(true).highContrastEnabled(true);
            case DEAF -> builder.vibrationAlertsEnabled(true).flashAlertsEnabled(true);
            case PHYSICAL -> builder.highContrastEnabled(false);
            case WOMEN_SAFETY -> builder.vibrationAlertsEnabled(true);
            default -> { /* MUTE: defaults are fine */ }
        }

        return builder.build();
    }
}
