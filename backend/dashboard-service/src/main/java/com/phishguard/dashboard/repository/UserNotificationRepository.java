package com.phishguard.dashboard.repository;

import com.phishguard.dashboard.model.UserNotification;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface UserNotificationRepository extends MongoRepository<UserNotification, String> {

    List<UserNotification> findByUserEmailOrderByCreatedAtDesc(String userEmail);

    List<UserNotification> findByUserIdOrderByCreatedAtDesc(String userId);

    long countByUserEmailAndReadFalse(String userEmail);
}
