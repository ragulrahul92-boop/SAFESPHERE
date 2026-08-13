package com.phishguard.phishing.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DetectEmailRequest {

    @NotBlank(message = "emailContent is required")
    private String emailContent;
    private String subject;
    private String sender;
}
