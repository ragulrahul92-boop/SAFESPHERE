package com.phishguard.phishing.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DetectRequest {

    @NotBlank(message = "url is required")
    private String url;
}
