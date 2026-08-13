package com.phishguard.dashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EmployeeTrainingProgressItem {
    private String name;
    private String email;
    private String dept;
    private String risk;
    private List<Integer> completions;
    private List<Integer> inProgress;
    private int totalModules;
    private int completedCount;
    private int inProgressCount;
    private String completionRate;
}
