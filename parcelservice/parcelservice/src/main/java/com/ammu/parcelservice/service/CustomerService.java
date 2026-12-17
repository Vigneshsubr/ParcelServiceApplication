package com.ammu.parcelservice.service;

import com.ammu.parcelservice.dto.AdminCatalogDto.CustomerRequest;
import com.ammu.parcelservice.dto.AdminCatalogDto.CustomerResponse;
import com.ammu.parcelservice.dto.ParcelResponse;
import com.ammu.parcelservice.entity.Customer;
import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.exception.BadRequestException;
import com.ammu.parcelservice.exception.ResourceNotFoundException;
import com.ammu.parcelservice.repository.CustomerRepository;
import com.ammu.parcelservice.repository.ParcelRepository;
import com.ammu.parcelservice.repository.ReceiptRecordRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Business logic for customer management and history tracking.
 */
@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final ParcelRepository parcelRepository;
    private final ReceiptRecordRepository receiptRepository;
    private final AuditService auditService;

    public CustomerService(
            CustomerRepository customerRepository,
            ParcelRepository parcelRepository,
            ReceiptRecordRepository receiptRepository,
            AuditService auditService
    ) {
        this.customerRepository = customerRepository;
        this.parcelRepository = parcelRepository;
        this.receiptRepository = receiptRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> searchCustomers(String search, boolean includeInactive) {
        String q = normalizeBlank(search);
        List<Customer> list = customerRepository.searchCustomers(q, includeInactive);
        return list.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ParcelResponse> getCustomerParcels(Long id) {
        Customer c = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id));
        return parcelRepository.findForCustomerScope(c.getId(), c.getPhone(), c.getUserId() != null ? c.getUserId() : -1L)
                .stream()
                .map(p -> ParcelResponse.from(p, receiptRepository.findByParcelNo(p.getParcelNo()).map(r -> r.getReceiptNumber()).orElse(null)))
                .toList();
    }

    @Transactional
    public CustomerResponse createCustomer(CustomerRequest req) {
        if (req == null) {
            throw new BadRequestException("Customer details are required.");
        }
        String name = normalizeBlank(req.name());
        if (name == null) {
            throw new BadRequestException("Customer name is required.");
        }
        String phone = normalizePhone(req.phone());
        if (phone == null) {
            throw new BadRequestException("Valid 10-digit phone number is required.");
        }
        if (customerRepository.findByPhone(phone).isPresent()) {
            throw new BadRequestException("Customer with phone " + phone + " already exists.");
        }

        String email = normalizeBlank(req.email());
        if (email != null && !email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw new BadRequestException("Please enter a valid email address.");
        }

        LocalDateTime now = LocalDateTime.now();
        Customer c = new Customer();
        c.setName(name);
        c.setPhone(phone);
        c.setEmail(email);
        c.setAddress(normalizeBlank(req.address()));
        c.setArea(normalizeBlank(req.area()));
        c.setActive(req.active() == null || req.active());
        c.setCreatedAt(now);
        c.setUpdatedAt(now);

        Customer saved = customerRepository.save(c);
        auditService.record("CUSTOMER_CREATED", "CUSTOMER", String.valueOf(saved.getId()), "Created customer " + saved.getName());
        return toResponse(saved);
    }

    @Transactional
    public CustomerResponse updateCustomer(Long id, CustomerRequest req) {
        if (req == null) {
            throw new BadRequestException("Customer details are required.");
        }
        Customer c = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id));

        String name = normalizeBlank(req.name());
        if (name == null) {
            throw new BadRequestException("Customer name is required.");
        }
        String phone = normalizePhone(req.phone());
        if (phone == null) {
            throw new BadRequestException("Valid 10-digit phone number is required.");
        }
        Optional<Customer> dup = customerRepository.findByPhone(phone);
        if (dup.isPresent() && !dup.get().getId().equals(id)) {
            throw new BadRequestException("Another customer already uses phone " + phone + ".");
        }

        String email = normalizeBlank(req.email());
        if (email != null && !email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw new BadRequestException("Please enter a valid email address.");
        }

        c.setName(name);
        c.setPhone(phone);
        c.setEmail(email);
        c.setAddress(normalizeBlank(req.address()));
        c.setArea(normalizeBlank(req.area()));
        if (req.active() != null) {
            c.setActive(req.active());
        }
        c.setUpdatedAt(LocalDateTime.now());

        Customer saved = customerRepository.save(c);
        auditService.record("CUSTOMER_UPDATED", "CUSTOMER", String.valueOf(saved.getId()), "Updated customer " + saved.getName());
        return toResponse(saved);
    }

    @Transactional
    public CustomerResponse toggleCustomer(Long id) {
        Customer c = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id));
        c.setActive(!c.isActive());
        c.setUpdatedAt(LocalDateTime.now());
        Customer saved = customerRepository.save(c);
        auditService.record("CUSTOMER_TOGGLED", "CUSTOMER", String.valueOf(id), saved.getName() + " active=" + saved.isActive());
        return toResponse(saved);
    }

    private CustomerResponse toResponse(Customer c) {
        List<Parcel> parcels = parcelRepository.findForCustomerScope(c.getId(), c.getPhone(), c.getUserId() != null ? c.getUserId() : -1L);
        BigDecimal total = parcels.stream()
                .map(p -> p.getAmount() != null ? p.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CustomerResponse(
                c.getId(),
                c.getUserId(),
                c.getName(),
                c.getPhone(),
                c.getEmail(),
                c.getAddress(),
                c.getArea(),
                c.isActive(),
                parcels.size(),
                total
        );
    }

    private static String normalizePhone(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String digits = raw.replaceAll("\\D", "");
        if (digits.length() == 12 && digits.startsWith("91")) {
            digits = digits.substring(2);
        }
        return digits.matches("^\\d{10}$") ? digits : null;
    }

    private static String normalizeBlank(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
