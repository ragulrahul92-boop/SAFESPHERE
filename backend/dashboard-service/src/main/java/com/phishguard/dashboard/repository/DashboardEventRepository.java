package com.phishguard.dashboard.repository;

import com.phishguard.dashboard.model.DashboardEvent;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DashboardEventRepository extends MongoRepository<DashboardEvent, String> {

    List<DashboardEvent> findByUserIdOrderByTimestampDesc(Object userId);

    List<DashboardEvent> findAllByOrderByTimestampDesc();

    List<DashboardEvent> findTop10ByUserIdOrderByTimestampDesc(Long userId);

    List<DashboardEvent> findTop10ByOrderByTimestampDesc();

    long countByUserId(Long userId);

    long countByUserIdAndRiskLevel(Long userId, String riskLevel);

    long countByUserIdAndSource(Long userId, String source);

    long countByRiskLevel(String riskLevel);

    long countByEventType(String eventType);

    long countBySource(String source);
}
