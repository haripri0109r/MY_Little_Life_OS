package com.lifeos.repository;

import com.lifeos.entity.DsaLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DsaLogRepository extends JpaRepository<DsaLog, String> {
    List<DsaLog> findAllByOrderBySolvedDateDescCreatedAtDesc();
}
