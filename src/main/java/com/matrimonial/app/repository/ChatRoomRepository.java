package com.matrimonial.app.repository;

import com.matrimonial.app.entity.ChatRoom;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChatRoomRepository extends JpaRepository<ChatRoom, Long> {

    @Query("SELECT c FROM ChatRoom c WHERE c.participant1Id = ?1 OR c.participant2Id = ?1")
    List<ChatRoom> findByParticipant(Long userId);

    Optional<ChatRoom> findByParticipant1IdAndParticipant2Id(Long p1, Long p2);

    @Query("SELECT c FROM ChatRoom c WHERE (c.participant1Id = ?1 AND c.participant2Id = ?2) OR (c.participant1Id = ?2 AND c.participant2Id = ?1)")
    Optional<ChatRoom> findBetweenUsers(Long user1Id, Long user2Id);
}
