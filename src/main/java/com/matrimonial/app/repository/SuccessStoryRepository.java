package com.matrimonial.app.repository;

import com.matrimonial.app.entity.SuccessStory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SuccessStoryRepository extends JpaRepository<SuccessStory, Long> {
    List<SuccessStory> findByUserIdOrderByCreatedAtDesc(Long userId);
}
