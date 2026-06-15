package com.sahayatri.platform.repository;

import com.sahayatri.platform.model.SOSAlert;
import com.sahayatri.platform.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SOSAlertRepository extends JpaRepository<SOSAlert, Long> {

    List<SOSAlert> findByUserOrderByTriggeredAtDesc(User user);
}
