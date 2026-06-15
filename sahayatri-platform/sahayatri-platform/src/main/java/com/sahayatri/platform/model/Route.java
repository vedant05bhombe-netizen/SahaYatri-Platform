package com.sahayatri.platform.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "routes")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Route {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String source;

    @Column(nullable = false)
    private String destination;

    @Column(name = "route_name")
    private String routeName;

    @Column(name = "estimated_time_minutes")
    private Integer estimatedTimeMinutes;

    @Column(name = "distance_km")
    private Double distanceKm;

    @Column(name = "wheelchair_accessible")
    private boolean wheelchairAccessible;

    @Column(name = "step_free")
    private boolean stepFree;

    @Column(name = "women_safe_route")
    private boolean womenSafeRoute;

    @Column(name = "well_lit")
    private boolean wellLit;

    @Column(name = "transport_mode")
    private String transportMode; // e.g. BUS, METRO, TRAIN, AUTO
}
