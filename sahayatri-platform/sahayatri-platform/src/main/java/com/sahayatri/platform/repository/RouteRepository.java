package com.sahayatri.platform.repository;

import com.sahayatri.platform.model.Route;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RouteRepository extends JpaRepository<Route, Long> {

    List<Route> findBySourceIgnoreCaseAndDestinationIgnoreCase(String source, String destination);

    List<Route> findBySourceContainingIgnoreCaseAndDestinationContainingIgnoreCase(String source, String destination);
}
