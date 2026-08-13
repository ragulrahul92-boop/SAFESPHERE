package com.phishguard.dashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TrainingProgressResponse {
    private String userEmail;
    private Map<String, Set<Integer>> completedLessons;
    private Map<String, Integer> quizScores;
    private int overallProgress;
    private int completedCoursesCount;
    private int certificatesEarned;
}
