package com.phishguard.dashboard.service;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.util.Properties;

@Service
public class EmailNotificationService {

    private static final Logger log = LoggerFactory.getLogger(EmailNotificationService.class);

    @Value("${MAIL_HOST:smtp.gmail.com}")
    private String mailHost;

    @Value("${MAIL_PORT:587}")
    private int mailPort;

    @Value("${MAIL_USERNAME:}")
    private String mailUsername;

    @Value("${MAIL_PASSWORD:}")
    private String mailPassword;

    @Value("${MAIL_FROM:noreply@phishguard-ai.com}")
    private String mailFrom;

    public boolean sendEmail(String toEmail, String subject, String bodyHtml) {
        if (toEmail == null || toEmail.isBlank()) {
            log.warn("Cannot send email: target toEmail is blank.");
            return false;
        }

        if (mailUsername == null || mailUsername.isBlank() || mailPassword == null || mailPassword.isBlank()) {
            log.warn("SMTP credentials not configured (MAIL_USERNAME/MAIL_PASSWORD blank). Email delivery skipped for recipient={}", toEmail);
            return false;
        }

        try {
            JavaMailSenderImpl mailSender = new JavaMailSenderImpl();
            mailSender.setHost(mailHost);
            mailSender.setPort(mailPort);
            mailSender.setUsername(mailUsername);
            mailSender.setPassword(mailPassword);

            Properties props = mailSender.getJavaMailProperties();
            props.put("mail.transport.protocol", "smtp");
            props.put("mail.smtp.auth", "true");
            props.put("mail.smtp.starttls.enable", "true");
            props.put("mail.debug", "false");

            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(mailFrom);
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(bodyHtml, true);

            mailSender.send(message);
            log.info("Email notification SENT successfully to recipient={}", toEmail);
            return true;
        } catch (Exception ex) {
            log.error("Failed to send email notification to recipient={}: {}", toEmail, ex.getMessage());
            return false;
        }
    }
}
