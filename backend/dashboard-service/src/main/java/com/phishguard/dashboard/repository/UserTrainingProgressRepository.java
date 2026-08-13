package com.phishguard.dashboard.repository;

import com.phishguard.dashboard.model.UserTrainingProgress;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface UserTrainingProgressRepository extends MongoRepository<UserTrainingProgress, String> {
    Optional<UserTrainingProgress> findByUserEmail(String userEmail);
}
