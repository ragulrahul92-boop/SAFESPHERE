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
public class AssignTrainingRequest {
    private int moduleId;
    private String moduleName;
    private String dept;
    private List<String> targetUserEmails;
    private String dueDate;
}
