package com.klassroom.repo;

import com.klassroom.domain.DirectMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;

public interface DirectMessageRepository extends JpaRepository<DirectMessage, Long> {
    @Query("select m from DirectMessage m where m.sender.id = :me or m.recipient.id = :me order by m.createdAt desc")
    List<DirectMessage> recent(Long me, Pageable page);

    @Query("select m from DirectMessage m where (m.sender.id = :a and m.recipient.id = :b) or (m.sender.id = :b and m.recipient.id = :a) order by m.createdAt desc")
    List<DirectMessage> thread(Long a, Long b, Pageable page);

    @Query("select m.sender.id, count(m) from DirectMessage m where m.recipient.id = :me and m.readAt is null group by m.sender.id")
    List<Object[]> unreadBySender(Long me);

    long countByRecipientIdAndReadAtIsNull(Long me);

    @Modifying
    @Query("update DirectMessage m set m.readAt = :now where m.recipient.id = :me and m.sender.id = :other and m.readAt is null")
    int markRead(Long me, Long other, Instant now);
}
