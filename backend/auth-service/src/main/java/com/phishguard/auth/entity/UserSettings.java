package com.phishguard.auth.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserSettings {

    @Builder.Default
    private String theme = "DARK";

    @Builder.Default
    private String language = "ENGLISH";

    @Builder.Default
    private boolean emailNotifications = true;

    @Builder.Default
    private boolean browserNotifications = true;

    @Builder.Default
    private boolean trainingReminders = true;

    @Builder.Default
    private boolean threatAlerts = true;

    @Builder.Default
    private boolean weeklySummaryReport = false;

    @Builder.Default
    private boolean autoScanClipboardUrls = true;

    @Builder.Default
    private boolean saveScanHistory = true;

    @Builder.Default
    private boolean twoFactorAuthentication = true;
}
