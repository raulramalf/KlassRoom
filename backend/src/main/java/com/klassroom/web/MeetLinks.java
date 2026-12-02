package com.klassroom.web;

import org.springframework.http.HttpStatus;

import java.net.URI;
import java.util.regex.Pattern;

/** Validación estricta de enlaces de Google Meet: solo https://meet.google.com/ con código válido. */
public final class MeetLinks {
    private static final Pattern CODE = Pattern.compile("^/[a-z]{3}-[a-z]{4}-[a-z]{3}$");
    private static final Pattern LOOKUP = Pattern.compile("^/lookup/[A-Za-z0-9_-]{6,64}$");

    private MeetLinks() {}

    /** Devuelve el enlace normalizado (sin parámetros ni fragmento) o lanza 400. */
    public static String normalize(String raw) {
        String msg = "Pega un enlace de Google Meet con este formato: https://meet.google.com/abc-defg-hij";
        if (raw == null) throw new ApiException(HttpStatus.BAD_REQUEST, msg);
        try {
            URI u = new URI(raw.strip());
            String path = u.getPath() == null ? "" : u.getPath();
            boolean ok = "https".equalsIgnoreCase(u.getScheme()) && "meet.google.com".equalsIgnoreCase(u.getHost())
                && u.getUserInfo() == null && u.getPort() == -1 && (CODE.matcher(path).matches() || LOOKUP.matcher(path).matches());
            if (!ok) throw new ApiException(HttpStatus.BAD_REQUEST, msg);
            return "https://meet.google.com" + path;
        } catch (java.net.URISyntaxException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, msg);
        }
    }
}
