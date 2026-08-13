package com.phishguard.auth.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProfilePictureMeta {
    private String fileName;
    private String originalName;
    private String contentType;
    private long fileSize;
    private String storagePath;
    @Builder.Default
    private Instant updatedAt = Instant.now();
}
