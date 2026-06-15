package com.sahayatri.platform.repository;

import com.sahayatri.platform.model.Station;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StationRepository extends JpaRepository<Station, Long> {

    List<Station> findByIsSafeStopTrue();

    List<Station> findByWheelchairAccessibleTrue();
}
