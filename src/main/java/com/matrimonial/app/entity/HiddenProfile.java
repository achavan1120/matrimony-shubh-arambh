package com.matrimonial.app.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "hidden_profiles", uniqueConstraints = {
        @UniqueConstraint(name = "uk_hidden_pair", columnNames = {"user_id", "hidden_user_id"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HiddenProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "hidden_user_id", nullable = false)
    private Long hiddenUserId;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
