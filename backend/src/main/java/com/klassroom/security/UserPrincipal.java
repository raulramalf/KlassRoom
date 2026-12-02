package com.klassroom.security;

import com.klassroom.domain.Role;

public record UserPrincipal(Long id, String email, String name, Role role) {
    public boolean isTeacher() { return role == Role.TEACHER; }
}
