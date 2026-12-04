package com.mws.api.tenant;

import com.mws.api.tenant.dto.CreateTenantUserRequest;
import com.mws.api.tenant.dto.TenantUserResponse;
import com.mws.api.tenant.dto.UpdateMembershipStatusRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users")
@PreAuthorize("hasRole('TENANT_ADMIN')")
public class TenantUserController {

    private final TenantUserService tenantUserService;

    public TenantUserController(TenantUserService tenantUserService) {
        this.tenantUserService = tenantUserService;
    }

    @GetMapping
    public ResponseEntity<List<TenantUserResponse>> listUsers(
            @RequestParam(name = "role", required = false) RoleCode role
    ) {
        return ResponseEntity.ok(tenantUserService.listTenantUsers(role));
    }

    @PostMapping
    public ResponseEntity<TenantUserResponse> createUser(@Valid @RequestBody CreateTenantUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(tenantUserService.createTenantUser(request));
    }

    @PatchMapping("/{userId}/status")
    public ResponseEntity<TenantUserResponse> updateStatus(
            @PathVariable UUID userId,
            @Valid @RequestBody UpdateMembershipStatusRequest request
    ) {
        return ResponseEntity.ok(tenantUserService.updateMembershipStatus(userId, request));
    }
}
