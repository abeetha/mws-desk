package com.mws.api.tenant;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TenantMembershipRepository extends JpaRepository<TenantMembership, UUID> {

    @Query("""
            SELECT m FROM TenantMembership m
            JOIN FETCH m.tenant t
            JOIN FETCH m.user u
            JOIN FETCH m.role r
            WHERE m.id = :membershipId
              AND t.id = :tenantId
              AND u.id = :userId
            """)
    Optional<TenantMembership> findDetailedByIdAndTenantIdAndUserId(
            @Param("membershipId") UUID membershipId,
            @Param("tenantId") UUID tenantId,
            @Param("userId") UUID userId
    );

    @Query("""
            SELECT m FROM TenantMembership m
            JOIN FETCH m.tenant t
            JOIN FETCH m.user u
            JOIN FETCH m.role r
            WHERE t.id = :tenantId
              AND u.id = :userId
            """)
    Optional<TenantMembership> findDetailedByTenantIdAndUserId(
            @Param("tenantId") UUID tenantId,
            @Param("userId") UUID userId
    );

    @Query("""
            SELECT m FROM TenantMembership m
            JOIN FETCH m.tenant t
            JOIN FETCH m.user u
            JOIN FETCH m.role r
            WHERE u.id = :userId
              AND LOWER(t.slug) = LOWER(:tenantSlug)
            """)
    Optional<TenantMembership> findDetailedByUserIdAndTenantSlug(
            @Param("userId") UUID userId,
            @Param("tenantSlug") String tenantSlug
    );

    @Query("""
            SELECT m FROM TenantMembership m
            JOIN FETCH m.tenant t
            JOIN FETCH m.user u
            JOIN FETCH m.role r
            WHERE u.id = :userId
              AND m.status = com.mws.api.tenant.MembershipStatus.ACTIVE
              AND t.status = com.mws.api.tenant.TenantStatus.ACTIVE
            ORDER BY m.createdAt ASC
            """)
    List<TenantMembership> findAllActiveDetailedByUserId(@Param("userId") UUID userId);

    @Query("""
            SELECT m FROM TenantMembership m
            JOIN FETCH m.tenant t
            JOIN FETCH m.user u
            JOIN FETCH m.role r
            WHERE t.id = :tenantId
            ORDER BY u.fullName ASC
            """)
    List<TenantMembership> findAllDetailedByTenantId(@Param("tenantId") UUID tenantId);

    @Query("""
            SELECT m FROM TenantMembership m
            JOIN FETCH m.tenant t
            JOIN FETCH m.user u
            JOIN FETCH m.role r
            WHERE t.id = :tenantId
              AND r.code = :roleCode
            ORDER BY u.fullName ASC
            """)
    List<TenantMembership> findAllDetailedByTenantIdAndRoleCode(
            @Param("tenantId") UUID tenantId,
            @Param("roleCode") RoleCode roleCode
    );

    @Query("""
            SELECT m FROM TenantMembership m
            JOIN FETCH m.user u
            JOIN FETCH m.role r
            WHERE m.tenant.id = :tenantId
              AND u.id IN :userIds
            """)
    List<TenantMembership> findAllByTenantIdAndUserIdIn(
            @Param("tenantId") UUID tenantId,
            @Param("userIds") Collection<UUID> userIds
    );
}
