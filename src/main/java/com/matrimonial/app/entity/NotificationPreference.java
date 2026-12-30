package com.matrimonial.app.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "notification_preferences")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationPreference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @Column(name = "user_id", unique = true, nullable = false)
    private Long userId;

    @Builder.Default
    @Column(name = "push_enabled", nullable = false)
    private boolean pushEnabled = true;

    @Builder.Default
    @Column(name = "sms_enabled", nullable = false)
    private boolean smsEnabled = true;

    @Builder.Default
    @Column(name = "whatsapp_enabled", nullable = false)
    private boolean whatsappEnabled = false;

    @Builder.Default
    @Column(name = "email_enabled", nullable = false)
    private boolean emailEnabled = true;

    @Builder.Default
    @Column(name = "notify_interests", nullable = false)
    private boolean notifyInterests = true;

    @Builder.Default
    @Column(name = "notify_messages", nullable = false)
    private boolean notifyMessages = true;

    @Builder.Default
    @Column(name = "notify_visitors", nullable = false)
    private boolean notifyVisitors = true;

    @Builder.Default
    @Column(name = "notify_matches", nullable = false)
    private boolean notifyMatches = true;
}
