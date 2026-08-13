package com.phishguard.dashboard.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.Map;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "user_training_progress")
public class UserTrainingProgress {
    @Id
    private String id;
    
    private String userEmail;
    
    // Map of courseId (as String "1".."7") -> Set of completed lesson indexes [0..4]
    private Map<String, Set<Integer>> completedLessons;
    
    // Map of courseId -> quiz score (e.g. 88, 91)
    private Map<String, Integer> quizScores;

    private Instant updatedAt;
}
