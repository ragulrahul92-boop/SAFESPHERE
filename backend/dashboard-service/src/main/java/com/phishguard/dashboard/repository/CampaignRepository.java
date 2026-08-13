package com.phishguard.dashboard.repository;

import com.phishguard.dashboard.model.Campaign;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CampaignRepository extends MongoRepository<Campaign, String> {
    boolean existsByName(String name);
}
