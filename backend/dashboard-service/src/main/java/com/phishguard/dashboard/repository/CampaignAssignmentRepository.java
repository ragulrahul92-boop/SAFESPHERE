package com.phishguard.dashboard.repository;

import com.phishguard.dashboard.model.CampaignAssignment;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CampaignAssignmentRepository extends MongoRepository<CampaignAssignment, String> {
    List<CampaignAssignment> findByCampaignId(String campaignId);
    List<CampaignAssignment> findByCampaignName(String campaignName);
    List<CampaignAssignment> findByUserEmailOrderByAssignedAtDesc(String userEmail);
    List<CampaignAssignment> findByUserIdOrderByAssignedAtDesc(String userId);
    Optional<CampaignAssignment> findByCampaignIdAndUserEmail(String campaignId, String userEmail);
}
