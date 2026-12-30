package com.matrimonial.app.repository;

import com.matrimonial.app.entity.SubscriptionOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SubscriptionOrderRepository extends JpaRepository<SubscriptionOrder, Long> {
    List<SubscriptionOrder> findByUserIdOrderByCreatedAtDesc(Long userId);
}
