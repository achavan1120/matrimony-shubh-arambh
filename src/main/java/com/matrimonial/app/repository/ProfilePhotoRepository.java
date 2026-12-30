package com.matrimonial.app.repository;

import com.matrimonial.app.entity.ProfilePhoto;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProfilePhotoRepository extends JpaRepository<ProfilePhoto, Long> {
    List<ProfilePhoto> findByUserIdOrderByPrimaryPhotoDescSortOrderAscIdAsc(Long userId);
    long countByUserId(Long userId);
    void deleteByUserIdAndId(Long userId, Long id);
}
