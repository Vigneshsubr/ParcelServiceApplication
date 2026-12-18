package com.ammu.parcelservice.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Immutable refund record linked to an original payment transaction without deleting payment history.
 */
@Entity
@Table(name = "payment_refunds", indexes = {
        @Index(name = "idx_pr_payment_id", columnList = "payment_id"),
        @Index(name = "idx_pr_parcel_no", columnList = "parcel_no")
})
public class PaymentRefund {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "refund_ref", length = 40, nullable = false, unique = true)
    private String refundRef;

    @Column(name = "payment_id", nullable = false)
    private Long paymentId;

    @Column(name = "parcel_no", length = 20, nullable = false)
    private String parcelNo;

    @Column(name = "refund_amount", precision = 10, scale = 2, nullable = false)
    private BigDecimal refundAmount;

    @Column(name = "reason", length = 255, nullable = false)
    private String reason;

    @Column(name = "refunded_by_user_id")
    private Long refundedByUserId;

    @Column(name = "refunded_by_name", length = 100)
    private String refundedByName;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getRefundRef() {
        return refundRef;
    }

    public void setRefundRef(String refundRef) {
        this.refundRef = refundRef;
    }

    public Long getPaymentId() {
        return paymentId;
    }

    public void setPaymentId(Long paymentId) {
        this.paymentId = paymentId;
    }

    public String getParcelNo() {
        return parcelNo;
    }

    public void setParcelNo(String parcelNo) {
        this.parcelNo = parcelNo;
    }

    public BigDecimal getRefundAmount() {
        return refundAmount;
    }

    public void setRefundAmount(BigDecimal refundAmount) {
        this.refundAmount = refundAmount;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public Long getRefundedByUserId() {
        return refundedByUserId;
    }

    public void setRefundedByUserId(Long refundedByUserId) {
        this.refundedByUserId = refundedByUserId;
    }

    public String getRefundedByName() {
        return refundedByName;
    }

    public void setRefundedByName(String refundedByName) {
        this.refundedByName = refundedByName;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
