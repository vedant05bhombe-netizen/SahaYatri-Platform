package com.sahayatri.platform.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "preferences")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Preferences {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "voice_speed")
    private Double voiceSpeed; // e.g. 1.0 = normal

    @Column(name = "language")
    private String language; // e.g. "en", "hi"

    @Column(name = "vibration_alerts_enabled")
    private boolean vibrationAlertsEnabled;

    @Column(name = "flash_alerts_enabled")
    private boolean flashAlertsEnabled;

    @Column(name = "voice_navigation_enabled")
    private boolean voiceNavigationEnabled;

    @Column(name = "high_contrast_enabled")
    private boolean highContrastEnabled;
}
