package com.matrimonial.app.repository;

import com.matrimonial.app.entity.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {

    @Query("SELECT m FROM Message m WHERE m.chatRoomId = ?1 ORDER BY m.sentAt ASC, m.id ASC")
    List<Message> findByChatRoomIdOrderBySentAtAsc(Long chatRoomId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Message m SET m.read = true WHERE m.chatRoomId = ?1 AND m.senderId != ?2 AND m.read = false")
    int markAsRead(Long chatRoomId, Long userId);
}
