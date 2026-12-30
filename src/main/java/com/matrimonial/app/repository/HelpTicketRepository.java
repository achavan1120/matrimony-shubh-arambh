package com.matrimonial.app.repository;

import com.matrimonial.app.entity.HelpTicket;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HelpTicketRepository extends JpaRepository<HelpTicket, Long> {
    List<HelpTicket> findByUserIdOrderByCreatedAtDesc(Long userId);
}
