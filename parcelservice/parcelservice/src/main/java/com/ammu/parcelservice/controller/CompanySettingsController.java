package com.ammu.parcelservice.controller;

import com.ammu.parcelservice.config.RequireRole;
import com.ammu.parcelservice.dto.AdminCatalogDto.CompanySettingsRequest;
import com.ammu.parcelservice.entity.CompanySettings;
import com.ammu.parcelservice.service.CompanySettingsService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * REST endpoints for organization profile and receipt branding settings.
 */
@RestController
@RequestMapping("/api/settings")
public class CompanySettingsController {

    private final CompanySettingsService settingsService;

    public CompanySettingsController(CompanySettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping("/public")
    public CompanySettings getPublicSettings() {
        return settingsService.getSettings();
    }

    @GetMapping
    public CompanySettings getSettings() {
        return settingsService.getSettings();
    }

    @PutMapping
    @RequireRole({"ADMIN"})
    public CompanySettings updateSettings(@RequestBody CompanySettingsRequest req) {
        return settingsService.updateSettings(req);
    }

    @PostMapping(value = "/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @RequireRole({"ADMIN"})
    public CompanySettings uploadLogo(@RequestParam("file") MultipartFile file) {
        return settingsService.uploadLogo(file);
    }
}
