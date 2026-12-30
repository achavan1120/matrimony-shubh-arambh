package com.matrimonial.app.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "subscription_orders", indexes = {
        @Index(name = "idx_sub_order_user", columnList = "user_id")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SubscriptionOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "plan_code", nullable = false, length = 32)
    private String planCode;

    @Column(name = "tier", nullable = false, length = 20)
    private String tier;

    @Column(name = "duration_months", nullable = false)
    private int durationMonths;

    @Column(name = "base_amount", nullable = false)
    private long baseAmount;

    @Column(name = "discount_amount", nullable = false)
    private long discountAmount;

    @Column(name = "tax_amount", nullable = false)
    private long taxAmount;

    @Column(name = "total_amount", nullable = false)
    private long totalAmount;

    @Column(name = "promo_code", length = 40)
    private String promoCode;

    @Column(name = "payment_method", length = 40)
    private String paymentMethod;

    @Column(name = "payment_status", nullable = false, length = 20)
    private String paymentStatus;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "valid_until")
    private LocalDateTime validUntil;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
