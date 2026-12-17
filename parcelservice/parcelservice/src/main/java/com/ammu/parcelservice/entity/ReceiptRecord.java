package com.ammu.parcelservice.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/**
 * Generated receipt number metadata linked to a parcel.
 */
@Entity
@Table(name = "receipts")
public class ReceiptRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "receipt_number", length = 40, nullable = false, unique = true)
    private String receiptNumber;

    @Column(name = "parcel_no", length = 20, nullable = false, unique = true)
    private String parcelNo;

    @Column(name = "issued_by", length = 100)
    private String issuedBy;

    @Column(name = "company_name_snapshot", length = 120)
    private String companyNameSnapshot;

    @Column(name = "footer_snapshot", length = 255)
    private String footerSnapshot;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getReceiptNumber() {
        return receiptNumber;
    }

    public void setReceiptNumber(String receiptNumber) {
        this.receiptNumber = receiptNumber;
    }

    public String getParcelNo() {
        return parcelNo;
    }

    public void setParcelNo(String parcelNo) {
        this.parcelNo = parcelNo;
    }

    public String getIssuedBy() {
        return issuedBy;
    }

    public void setIssuedBy(String issuedBy) {
        this.issuedBy = issuedBy;
    }

    public String getCompanyNameSnapshot() {
        return companyNameSnapshot;
    }

    public void setCompanyNameSnapshot(String companyNameSnapshot) {
        this.companyNameSnapshot = companyNameSnapshot;
    }

    public String getFooterSnapshot() {
        return footerSnapshot;
    }

    public void setFooterSnapshot(String footerSnapshot) {
        this.footerSnapshot = footerSnapshot;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
