package com.phishguard.auth.dto;

import com.phishguard.auth.entity.UserSettings;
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
public class SettingsResponse {

    private String theme;
    private String language;
    private boolean emailNotifications;
    private boolean browserNotifications;
    private boolean trainingReminders;
    private boolean threatAlerts;
    private boolean weeklySummaryReport;
    private boolean autoScanClipboardUrls;
    private boolean saveScanHistory;
    private boolean twoFactorAuthentication;

    public static SettingsResponse fromEntity(UserSettings s) {
        if (s == null) {
            s = new UserSettings();
        }
        return SettingsResponse.builder()
                .theme(s.getTheme() != null ? s.getTheme() : "DARK")
                .language(s.getLanguage() != null ? s.getLanguage() : "ENGLISH")
                .emailNotifications(s.isEmailNotifications())
                .browserNotifications(s.isBrowserNotifications())
                .trainingReminders(s.isTrainingReminders())
                .threatAlerts(s.isThreatAlerts())
                .weeklySummaryReport(s.isWeeklySummaryReport())
                .autoScanClipboardUrls(s.isAutoScanClipboardUrls())
                .saveScanHistory(s.isSaveScanHistory())
                .twoFactorAuthentication(s.isTwoFactorAuthentication())
                .build();
    }
}
