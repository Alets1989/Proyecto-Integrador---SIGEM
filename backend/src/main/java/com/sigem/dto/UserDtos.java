package com.sigem.dto;

import com.sigem.domain.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class UserDtos {

    private UserDtos() {
    }

    public record UserSummary(Long id, String fullName, String email) {
    }

    public record UserResponse(
            Long id,
            String firstName,
            String lastName,
            String fullName,
            String email,
            Role role,
            String roleLabel,
            String phone,
            Long departmentId,
            String departmentName,
            boolean active,
            Instant createdAt
    ) {
    }

    public record CreateUserRequest(
            @NotBlank @Size(max = 80) String firstName,
            @NotBlank @Size(max = 80) String lastName,
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank @Size(min = 8, max = 72) String password,
            @NotNull Role role,
            Long departmentId,
            @Size(max = 30) String phone,
            Boolean active
    ) {
    }

    public record UpdateUserRequest(
            @NotBlank @Size(max = 80) String firstName,
            @NotBlank @Size(max = 80) String lastName,
            @NotBlank @Email @Size(max = 160) String email,
            @Size(min = 8, max = 72) String password,
            @NotNull Role role,
            Long departmentId,
            @Size(max = 30) String phone,
            Boolean active
    ) {
    }

    public record StatusRequest(@NotNull Boolean active) {
    }
}
