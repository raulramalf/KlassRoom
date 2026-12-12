package com.klassroom.repo;

import com.klassroom.domain.AdminAudit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AdminAuditRepository extends JpaRepository<AdminAudit, Long> {
    Page<AdminAudit> findAllByOrderByCreatedAtDesc(Pageable page);
}
