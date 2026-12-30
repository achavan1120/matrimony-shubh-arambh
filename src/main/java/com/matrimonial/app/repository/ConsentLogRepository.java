package com.matrimonial.app.repository;

import com.matrimonial.app.entity.ConsentLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ConsentLogRepository extends JpaRepository<ConsentLog, Long> {
    List<ConsentLog> findByUserIdOrderByRecordedAtDesc(Long userId);
}
