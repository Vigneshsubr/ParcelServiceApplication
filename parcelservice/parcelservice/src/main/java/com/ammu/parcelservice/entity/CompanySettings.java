package com.ammu.parcelservice.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/**
 * Organization branding and receipt configuration stored in MySQL.
 */
@Entity
@Table(name = "company_settings")
public class CompanySettings {

    @Id
    private Long id = 1L;

    @Column(name = "company_name", length = 120, nullable = false)
    private String companyName = "AMMU PARCEL SERVICE";

    @Column(name = "tagline", length = 160)
    private String tagline = "Fast & Reliable Parcel Delivery";

    @Column(name = "phone", length = 30)
    private String phone = "+91 98765 43210";

    @Column(name = "email", length = 120)
    private String email = "support@ammuparcel.in";

    @Column(name = "address", length = 255)
    private String address = "Salem Central Hub, Tamil Nadu";

    @Column(name = "gst_no", length = 40)
    private String gstNo;

    @Column(name = "logo_url", length = 255)
    private String logoUrl;

    @Column(name = "receipt_header", length = 200)
    private String receiptHeader = "EXPRESS PARCEL RECEIPT";

    @Column(name = "receipt_footer", length = 255)
    private String receiptFooter = "Thank you for choosing Ammu Parcel Service. Track online with your parcel/tracking ID.";

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCompanyName() {
        return companyName;
    }

    public void setCompanyName(String companyName) {
        this.companyName = companyName;
    }

    public String getTagline() {
        return tagline;
    }

    public void setTagline(String tagline) {
        this.tagline = tagline;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getGstNo() {
        return gstNo;
    }

    public void setGstNo(String gstNo) {
        this.gstNo = gstNo;
    }

    public String getLogoUrl() {
        return logoUrl;
    }

    public void setLogoUrl(String logoUrl) {
        this.logoUrl = logoUrl;
    }

    public String getReceiptHeader() {
        return receiptHeader;
    }

    public void setReceiptHeader(String receiptHeader) {
        this.receiptHeader = receiptHeader;
    }

    public String getReceiptFooter() {
        return receiptFooter;
    }

    public void setReceiptFooter(String receiptFooter) {
        this.receiptFooter = receiptFooter;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
