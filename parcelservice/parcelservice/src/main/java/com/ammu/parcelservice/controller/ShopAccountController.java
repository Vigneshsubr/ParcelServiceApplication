package com.ammu.parcelservice.controller;

import com.ammu.parcelservice.config.RequireRole;
import com.ammu.parcelservice.dto.ShopAccountDto.ShopAccountSummaryResponse;
import com.ammu.parcelservice.dto.ShopAccountDto.ShopPaymentRequest;
import com.ammu.parcelservice.dto.ShopAccountDto.ShopStatementResponse;
import com.ammu.parcelservice.service.ShopAccountService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST API for Shop ACCOUNT credit ledger, statements, and partial/bulk shop payments.
 */
@RestController
@RequestMapping("/api/shop-accounts")
@RequireRole({"ADMIN"})
public class ShopAccountController {

    private final ShopAccountService shopAccountService;

    public ShopAccountController(ShopAccountService shopAccountService) {
        this.shopAccountService = shopAccountService;
    }

    @GetMapping
    public List<ShopAccountSummaryResponse> listShopAccounts(@RequestParam(required = false) String search) {
        return shopAccountService.listShopAccountSummaries(search);
    }

    @GetMapping("/{shopId}/statement")
    public ShopStatementResponse getShopStatementById(
            @PathVariable Long shopId,
            @RequestParam(required = false) String shopName
    ) {
        return shopAccountService.getShopStatement(shopId > 0 ? shopId : null, shopName);
    }

    @GetMapping("/statement")
    public ShopStatementResponse getShopStatementByName(@RequestParam String shopName) {
        return shopAccountService.getShopStatement(null, shopName);
    }

    @PostMapping("/payments")
    public ResponseEntity<ShopStatementResponse> recordShopPayment(@RequestBody ShopPaymentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(shopAccountService.recordShopPayment(request));
    }
}
