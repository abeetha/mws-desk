package com.mws.api.tenant;

import com.mws.api.common.exception.BadRequestException;
import com.mws.api.common.exception.ConflictException;
import com.mws.api.common.exception.ResourceNotFoundException;
import com.mws.api.security.TenantContext;
import com.mws.api.security.TenantUserPrincipal;
import com.mws.api.tenant.dto.CreateTenantUserRequest;
import com.mws.api.tenant.dto.TenantUserResponse;
import com.mws.api.tenant.dto.UpdateMembershipStatusRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class TenantUserService {

    private final TenantRepository tenantRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final TenantMembershipRepository membershipRepository;
    private final PasswordEncoder passwordEncoder;

    public TenantUserService(
            TenantRepository tenantRepository,
            UserRepository userRepository,
            RoleRepository roleRepository,
            TenantMembershipRepository membershipRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.tenantRepository = tenantRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.membershipRepository = membershipRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<TenantUserResponse> listTenantUsers(RoleCode roleFilter) {
        UUID tenantId = TenantContext.requireTenantId();
        List<TenantMembership> memberships = roleFilter != null
                ? membershipRepository.findAllDetailedByTenantIdAndRoleCode(tenantId, roleFilter)
                : membershipRepository.findAllDetailedByTenantId(tenantId);
        return memberships.stream().map(TenantUserResponse::from).toList();
    }

    @Transactional
    public TenantUserResponse createTenantUser(CreateTenantUserRequest request) {
        UUID tenantId = TenantContext.requireTenantId();
        Tenant tenant = tenantRepository.findById(tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Tenant not found."));

        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("A user with this email address already exists.");
        }

        Role role = roleRepository.findByCode(request.role())
                .orElseThrow(() -> new BadRequestException("Unsupported role."));

        User user = userRepository.save(new User(
                normalizedEmail,
                request.fullName().trim(),
                passwordEncoder.encode(request.password())
        ));

        TenantMembership membership = membershipRepository.save(new TenantMembership(tenant, user, role));
        return TenantUserResponse.from(membership);
    }

    @Transactional
    public TenantUserResponse updateMembershipStatus(UUID targetUserId, UpdateMembershipStatusRequest request) {
        TenantUserPrincipal principal = TenantContext.requirePrincipal();
        UUID tenantId = principal.getTenantId();

        if (principal.getUserId().equals(targetUserId) && request.status() == MembershipStatus.SUSPENDED) {
            throw new BadRequestException("Administrators cannot suspend their own membership.");
        }

        TenantMembership membership = membershipRepository
                .findDetailedByTenantIdAndUserId(tenantId, targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        membership.setStatus(request.status());
        membershipRepository.save(membership);
        return TenantUserResponse.from(membership);
    }
}
