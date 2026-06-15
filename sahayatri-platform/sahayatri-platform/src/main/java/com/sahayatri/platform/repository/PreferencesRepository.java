package com.sahayatri.platform.repository;

import com.sahayatri.platform.model.Preferences;
import com.sahayatri.platform.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PreferencesRepository extends JpaRepository<Preferences, Long> {

    Optional<Preferences> findByUser(User user);
}
