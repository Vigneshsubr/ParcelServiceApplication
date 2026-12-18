package com.ammu.parcelservice.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Payment ledger entry supporting partial/full collections and refunds without duplicate billing.
 */
@Entity
@Table(name = "payments")
public class PaymentTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "payment_ref", length = 40, nullable = false, unique = true)
    private String paymentRef;

    @Column(name = "parcel_no", length = 20, nullable = false)
    private String parcelNo;

    @Column(name = "amount", precision = 10, scale = 2, nullable = false)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_mode", length = 30, nullable = false, columnDefinition = "VARCHAR(30) NOT NULL")
    private PaymentMode paymentMode;

    @Column(name = "payment_status", length = 30, nullable = false)
    private String paymentStatus = "SUCCESS";

    @Column(name = "collected_by_user_id")
    private Long collectedByUserId;

    @Column(name = "collected_by_name", length = 100)
    private String collectedByName;

    @Column(name = "notes", length = 255)
    private String notes;

    @Column(name = "collected_at", nullable = false)
    private LocalDateTime collectedAt;

    @Column(name = "refunded_amount", precision = 10, scale = 2)
    private BigDecimal refundedAmount = BigDecimal.ZERO;

    @Column(name = "idempotency_key", length = 80, unique = true)
    private String idempotencyKey;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getPaymentRef() {
        return paymentRef;
    }

    public void setPaymentRef(String paymentRef) {
        this.paymentRef = paymentRef;
    }

    public String getParcelNo() {
        return parcelNo;
    }

    public void setParcelNo(String parcelNo) {
        this.parcelNo = parcelNo;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public PaymentMode getPaymentMode() {
        return paymentMode;
    }

    public void setPaymentMode(PaymentMode paymentMode) {
        this.paymentMode = paymentMode;
    }

    public String getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(String paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public Long getCollectedByUserId() {
        return collectedByUserId;
    }

    public void setCollectedByUserId(Long collectedByUserId) {
        this.collectedByUserId = collectedByUserId;
    }

    public String getCollectedByName() {
        return collectedByName;
    }

    public void setCollectedByName(String collectedByName) {
        this.collectedByName = collectedByName;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public LocalDateTime getCollectedAt() {
        return collectedAt;
    }

    public void setCollectedAt(LocalDateTime collectedAt) {
        this.collectedAt = collectedAt;
    }

    public BigDecimal getRefundedAmount() {
        return refundedAmount != null ? refundedAmount : BigDecimal.ZERO;
    }

    public void setRefundedAmount(BigDecimal refundedAmount) {
        this.refundedAmount = refundedAmount;
    }

    public String getIdempotencyKey() {
        return idempotencyKey;
    }

    public void setIdempotencyKey(String idempotencyKey) {
        this.idempotencyKey = idempotencyKey;
    }
}
