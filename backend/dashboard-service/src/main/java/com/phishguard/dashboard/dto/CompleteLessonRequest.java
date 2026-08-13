package com.phishguard.dashboard.dto;

import lombok.Data;

@Data
public class CompleteLessonRequest {
    private int courseId;
    private int lessonIndex;
    private Integer quizScore;
}
