package com.klassroom.web;

import org.springframework.http.HttpStatus;

import java.net.URI;

/** Validación de enlaces de usuario: solo http/https (evita esquemas peligrosos como javascript:). */
public final class Links {
    private Links() {}

    public static String requireHttp(String url) {
        if (url == null || url.isBlank()) return null;
        try {
            URI u = new URI(url.trim());
            String scheme = u.getScheme();
            if (u.getHost() == null || scheme == null
                    || !(scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "El enlace debe empezar por http:// o https://");
            }
            return u.toString();
        } catch (java.net.URISyntaxException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Enlace no válido");
        }
    }
}
