package com.ammu.parcelservice.service;

import com.ammu.parcelservice.dto.AdminCatalogDto.CompanySettingsRequest;
import com.ammu.parcelservice.entity.CompanySettings;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.repository.CompanySettingsRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * Persists organization branding, receipt headers/footers, and logo upload.
 */
@Service
public class CompanySettingsService {

    private static final Set<String> ALLOWED_EXT = Set.of("jpg", "jpeg", "png", "webp", "svg");

    private final CompanySettingsRepository settingsRepository;
    private final AuditService auditService;
    private final Path uploadRoot;

    public CompanySettingsService(
            CompanySettingsRepository settingsRepository,
            AuditService auditService,
            @Value("${app.upload.dir:uploads}") String uploadDir
    ) {
        this.settingsRepository = settingsRepository;
        this.auditService = auditService;
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @Transactional(readOnly = true)
    public CompanySettings getSettings() {
        return settingsRepository.findById(1L).orElseGet(CompanySettings::new);
    }

    @Transactional
    public CompanySettings updateSettings(CompanySettingsRequest req) {
        if (req == null) {
            throw new BadRequestException("Company settings payload is required.");
        }
        String name = normalizeBlank(req.companyName());
        if (name == null) {
            throw new BadRequestException("Company name is required.");
        }

        CompanySettings cs = settingsRepository.findById(1L).orElseGet(CompanySettings::new);
        cs.setId(1L);
        cs.setCompanyName(name);
        cs.setTagline(normalizeBlank(req.tagline()));
        cs.setPhone(normalizeBlank(req.phone()));
        cs.setEmail(normalizeBlank(req.email()));
        cs.setAddress(normalizeBlank(req.address()));
        cs.setGstNo(normalizeBlank(req.gstNo()));
        cs.setReceiptHeader(normalizeBlank(req.receiptHeader()));
        cs.setReceiptFooter(normalizeBlank(req.receiptFooter()));
        cs.setUpdatedAt(LocalDateTime.now());

        CompanySettings saved = settingsRepository.save(cs);
        auditService.record("SETTINGS_UPDATED", "COMPANY_SETTINGS", "1", "Updated company & receipt settings");
        return saved;
    }

    @Transactional
    public CompanySettings uploadLogo(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Logo file is required.");
        }
        String original = file.getOriginalFilename();
        String ext = "png";
        if (original != null && original.contains(".")) {
            String candidate = original.substring(original.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
            if (!ALLOWED_EXT.contains(candidate)) {
                throw new BadRequestException("Allowed logo formats: jpg, jpeg, png, webp, svg.");
            }
            ext = candidate;
        }
        String filename = "company_logo_" + UUID.randomUUID().toString().substring(0, 8) + "." + ext;
        try {
            Files.createDirectories(uploadRoot);
            Path target = uploadRoot.resolve(filename).normalize();
            if (!target.startsWith(uploadRoot)) {
                throw new BadRequestException("Invalid upload path.");
            }
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store logo: " + ex.getMessage(), ex);
        }

        CompanySettings cs = settingsRepository.findById(1L).orElseGet(CompanySettings::new);
        cs.setId(1L);
        cs.setLogoUrl("/uploads/" + filename);
        cs.setUpdatedAt(LocalDateTime.now());
        CompanySettings saved = settingsRepository.save(cs);
        auditService.record("LOGO_UPDATED", "COMPANY_SETTINGS", "1", "Uploaded new company logo");
        return saved;
    }

    private static String normalizeBlank(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
