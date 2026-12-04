package com.mws.api.ticket;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Strictly tenant-scoped repository for Ticket entities.
 * Application services must NEVER invoke unscoped findById(UUID) on Ticket entities.
 */
public interface TicketRepository extends JpaRepository<Ticket, UUID>, JpaSpecificationExecutor<Ticket> {

    Page<Ticket> findByTenantId(UUID tenantId, Pageable pageable);

    Optional<Ticket> findByIdAndTenantId(UUID id, UUID tenantId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Ticket t WHERE t.id = :id AND t.tenantId = :tenantId")
    Optional<Ticket> findByIdAndTenantIdForUpdate(@Param("id") UUID id, @Param("tenantId") UUID tenantId);

    @Query("SELECT t FROM Ticket t WHERE t.tenantId = :tenantId AND t.currentAssigneeUserId = :assigneeUserId")
    Page<Ticket> findAssignedTicketsByTenantId(
            @Param("tenantId") UUID tenantId,
            @Param("assigneeUserId") UUID assigneeUserId,
            Pageable pageable
    );

    @Query("""
            SELECT t FROM Ticket t
            WHERE t.tenantId = :tenantId
              AND (t.currentAssigneeUserId = :userId OR t.createdByUserId = :userId)
            """)
    Page<Ticket> findAuthorizedAgentTicketsByTenantId(
            @Param("tenantId") UUID tenantId,
            @Param("userId") UUID userId,
            Pageable pageable
    );

    @Query("SELECT t FROM Ticket t WHERE t.id = :id AND t.tenantId = :tenantId AND t.createdByUserId = :requesterId")
    Optional<Ticket> findByIdAndTenantIdAndRequesterId(
            @Param("id") UUID id,
            @Param("tenantId") UUID tenantId,
            @Param("requesterId") UUID requesterId
    );

    @Query("SELECT t FROM Ticket t WHERE t.tenantId = :tenantId AND t.createdByUserId = :requesterId")
    Page<Ticket> findByTenantIdAndRequesterId(
            @Param("tenantId") UUID tenantId,
            @Param("requesterId") UUID requesterId,
            Pageable pageable
    );

    long countByTenantId(UUID tenantId);

    @Query("SELECT t.status, COUNT(t) FROM Ticket t WHERE t.tenantId = :tenantId GROUP BY t.status")
    List<Object[]> countByStatusForTenant(@Param("tenantId") UUID tenantId);

    @Query("SELECT t.priority, COUNT(t) FROM Ticket t WHERE t.tenantId = :tenantId GROUP BY t.priority")
    List<Object[]> countByPriorityForTenant(@Param("tenantId") UUID tenantId);

    @Query("""
            SELECT COUNT(t) FROM Ticket t
            WHERE t.tenantId = :tenantId
              AND t.currentAssigneeUserId IS NULL
              AND t.status = com.mws.api.ticket.TicketStatus.OPEN
            """)
    long countUnassignedOpenForTenant(@Param("tenantId") UUID tenantId);

    @Query("""
            SELECT t.status, COUNT(t) FROM Ticket t
            WHERE t.tenantId = :tenantId
              AND (t.currentAssigneeUserId = :userId OR t.createdByUserId = :userId)
            GROUP BY t.status
            """)
    List<Object[]> countByStatusForAgent(@Param("tenantId") UUID tenantId, @Param("userId") UUID userId);

    @Query("""
            SELECT t.priority, COUNT(t) FROM Ticket t
            WHERE t.tenantId = :tenantId
              AND (t.currentAssigneeUserId = :userId OR t.createdByUserId = :userId)
            GROUP BY t.priority
            """)
    List<Object[]> countByPriorityForAgent(@Param("tenantId") UUID tenantId, @Param("userId") UUID userId);

    @Query("""
            SELECT t.status, COUNT(t) FROM Ticket t
            WHERE t.tenantId = :tenantId
              AND t.createdByUserId = :requesterId
            GROUP BY t.status
            """)
    List<Object[]> countByStatusForRequester(@Param("tenantId") UUID tenantId, @Param("requesterId") UUID requesterId);

    @Query("""
            SELECT t.priority, COUNT(t) FROM Ticket t
            WHERE t.tenantId = :tenantId
              AND t.createdByUserId = :requesterId
            GROUP BY t.priority
            """)
    List<Object[]> countByPriorityForRequester(@Param("tenantId") UUID tenantId, @Param("requesterId") UUID requesterId);
}
