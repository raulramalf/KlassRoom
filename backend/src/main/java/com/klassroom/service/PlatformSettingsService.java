package com.klassroom.service;

import com.klassroom.domain.PlatformSettings;
import com.klassroom.repo.PlatformSettingsRepository;
import org.springframework.stereotype.Service;

@Service
public class PlatformSettingsService {
    private final PlatformSettingsRepository repo;

    public PlatformSettingsService(PlatformSettingsRepository repo) { this.repo = repo; }

    /** Devuelve los ajustes vigentes; si aún no existen, crea la fila con los valores por defecto. */
    public PlatformSettings get() { return repo.findById(1L).orElseGet(() -> repo.save(new PlatformSettings())); }

    public PlatformSettings save(PlatformSettings s) { return repo.save(s); }
}
