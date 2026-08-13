package com.phishguard.dashboard.repository;

import com.phishguard.dashboard.model.TrainingAssignment;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TrainingAssignmentRepository extends MongoRepository<TrainingAssignment, String> {
    List<TrainingAssignment> findByUserEmail(String userEmail);
    List<TrainingAssignment> findByUserId(String userId);
    List<TrainingAssignment> findByModuleId(int moduleId);
    List<TrainingAssignment> findByDepartment(String department);
    List<TrainingAssignment> findByModuleIdAndUserEmail(int moduleId, String userEmail);
}
