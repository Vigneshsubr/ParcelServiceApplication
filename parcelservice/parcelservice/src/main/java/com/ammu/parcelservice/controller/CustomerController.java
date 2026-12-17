package com.ammu.parcelservice.controller;

import com.ammu.parcelservice.config.RequireRole;
import com.ammu.parcelservice.dto.AdminCatalogDto.CustomerRequest;
import com.ammu.parcelservice.dto.AdminCatalogDto.CustomerResponse;
import com.ammu.parcelservice.dto.ParcelResponse;
import com.ammu.parcelservice.service.CustomerService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST endpoints for managing customers and viewing customer parcel history.
 */
@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping
    @RequireRole({"ADMIN", "STAFF"})
    public List<CustomerResponse> searchCustomers(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "false") boolean includeInactive
    ) {
        return customerService.searchCustomers(search, includeInactive);
    }

    @GetMapping("/{id}/parcels")
    @RequireRole({"ADMIN", "STAFF"})
    public List<ParcelResponse> getCustomerParcels(@PathVariable Long id) {
        return customerService.getCustomerParcels(id);
    }

    @PostMapping
    @RequireRole({"ADMIN", "STAFF"})
    public ResponseEntity<CustomerResponse> createCustomer(@RequestBody CustomerRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(customerService.createCustomer(req));
    }

    @PutMapping("/{id}")
    @RequireRole({"ADMIN", "STAFF"})
    public CustomerResponse updateCustomer(@PathVariable Long id, @RequestBody CustomerRequest req) {
        return customerService.updateCustomer(id, req);
    }

    @PatchMapping("/{id}/toggle")
    @RequireRole({"ADMIN"})
    public CustomerResponse toggleCustomer(@PathVariable Long id) {
        return customerService.toggleCustomer(id);
    }
}
