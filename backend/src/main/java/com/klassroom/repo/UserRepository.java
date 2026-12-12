package com.klassroom.repo;

import com.klassroom.domain.Role;
import com.klassroom.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);

    long countByRole(Role role);
    long countByActiveFalse();
    long countByActiveTrueAndLastSeenAtAfter(Instant since);

    @Modifying
    @Transactional
    @Query("update User u set u.lastSeenAt = :now where u.id = :id")
    void touch(Long id, Instant now);

    List<User> findByIdIn(Collection<Long> ids);
}
