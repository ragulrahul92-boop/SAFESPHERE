package com.phishguard.dashboard.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.Set;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Document(collection = "training_assignments")
public class TrainingAssignment {
    @Id
    private String id;
    private int moduleId;            // 1 to 7
    private String moduleName;       // e.g. "Email Security Fundamentals"
    private String category;         // e.g. "Email", "URL", "Password"
    private String level;            // "Beginner", "Intermediate", "Advanced"
    private String duration;         // "45 min"
    private String icon;             // "📧"
    
    private String userId;
    private String userEmail;
    private String userName;
    private String department;
    private String assignedBy;       // Admin email
    
    private String status;           // "ASSIGNED", "IN_PROGRESS", "COMPLETED", "OVERDUE"
    private int totalLessons;        // e.g. 5
    private int completedLessonsCount; // e.g. 3
    private Set<Integer> completedLessonIndexes; // e.g. [0, 1, 2]
    private int progressPercentage;  // e.g. 60
    
    private Instant assignedAt;
    private Instant startedAt;
    private Instant completedAt;
    private Instant dueDate;
}
