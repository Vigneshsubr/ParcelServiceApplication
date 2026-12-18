package com.ammu.parcelservice.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * JPA entity representing a booked parcel and its delivery/payment state.
 */
@Entity
@Table(name = "parcel")
public class Parcel {

    @Id
    @Column(name = "parcel_no", length = 10, nullable = false)
    private String parcelNo;

    @Column(name = "shop_name", length = 100, nullable = false)
    private String shopName;

    @Column(name = "delivery_shop", length = 100)
    private String deliveryShop;

    @Column(name = "brought_by", length = 50)
    private String broughtBy;

    @Column(name = "sender_mobile", length = 20)
    private String senderPhone;

    @Column(name = "receiver_addr", length = 200, nullable = false)
    private String receiverAddr;

    @Column(name = "area", length = 50, nullable = false)
    private String area;

    @Column(name = "box_count", nullable = false)
    private Integer boxCount = 1;

    @Column(name = "amount", precision = 10, scale = 2, nullable = false)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_type", nullable = false, columnDefinition = "VARCHAR(30) NOT NULL")
    private PaymentType paymentType;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_mode", columnDefinition = "VARCHAR(30)")
    private PaymentMode paymentMode;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, columnDefinition = "VARCHAR(30) NOT NULL")
    private ParcelStatus status = ParcelStatus.BOOKED;

    @Column(name = "delivery_boy", length = 50)
    private String deliveryBoy;

    @Column(name = "booked_date", nullable = false, updatable = false)
    private LocalDateTime bookedDate;

    @Column(name = "delivered_date")
    private LocalDate deliveredDate;

    @Column(name = "photo_url", length = 255)
    private String photoUrl;

    @Column(name = "tracking_number", length = 30, unique = true)
    private String trackingNumber;

    @Column(name = "customer_id")
    private Long customerId;

    @Column(name = "created_by_user_id")
    private Long createdByUserId;

    @Column(name = "area_id")
    private Long areaId;

    @Column(name = "unit_price_per_box", precision = 10, scale = 2)
    private BigDecimal unitPricePerBox;

    @Column(name = "paid_amount", precision = 10, scale = 2)
    private BigDecimal paidAmount;

    @Column(name = "cancelled_reason", length = 255)
    private String cancelledReason;

    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;

    @Column(name = "cancelled_by", length = 60)
    private String cancelledBy;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "scheduled_delivery_date")
    private LocalDate scheduledDeliveryDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "collection_status", columnDefinition = "VARCHAR(30)")
    private CollectionStatus collectionStatus;

    @Column(name = "delivery_timestamp")
    private LocalDateTime deliveryTimestamp;

    @Column(name = "failure_reason", length = 160)
    private String failureReason;

    @Column(name = "booked_by_name", length = 100)
    private String bookedByName;

    @Column(name = "assigned_staff_user_id")
    private Long assignedStaffUserId;

    @Column(name = "reschedule_count")
    private Integer rescheduleCount = 0;

    @Column(name = "return_reason", length = 255)
    private String returnReason;

    @Column(name = "return_requested_by", length = 100)
    private String returnRequestedBy;

    @Column(name = "return_requested_at")
    private LocalDateTime returnRequestedAt;

    @Column(name = "return_reviewed_by", length = 100)
    private String returnReviewedBy;

    @Column(name = "return_reviewed_at")
    private LocalDateTime returnReviewedAt;

    @Column(name = "return_rejection_reason", length = 255)
    private String returnRejectionReason;

    public String getParcelNo() {
        return parcelNo;
    }

    public void setParcelNo(String parcelNo) {
        this.parcelNo = parcelNo;
    }

    public String getShopName() {
        return shopName;
    }

    public void setShopName(String shopName) {
        this.shopName = shopName;
    }

    public String getDeliveryShop() {
        return deliveryShop;
    }

    public void setDeliveryShop(String deliveryShop) {
        this.deliveryShop = deliveryShop;
    }

    public String getBroughtBy() {
        return broughtBy;
    }

    public void setBroughtBy(String broughtBy) {
        this.broughtBy = broughtBy;
    }

    public String getSenderPhone() {
        return senderPhone;
    }

    public void setSenderPhone(String senderPhone) {
        this.senderPhone = senderPhone;
    }

    public String getReceiverAddr() {
        return receiverAddr;
    }

    public void setReceiverAddr(String receiverAddr) {
        this.receiverAddr = receiverAddr;
    }

    public String getArea() {
        return area;
    }

    public void setArea(String area) {
        this.area = area;
    }

    public Integer getBoxCount() {
        return boxCount;
    }

    public void setBoxCount(Integer boxCount) {
        this.boxCount = boxCount;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public PaymentType getPaymentType() {
        return paymentType;
    }

    public void setPaymentType(PaymentType paymentType) {
        this.paymentType = paymentType;
    }

    public PaymentMode getPaymentMode() {
        return paymentMode;
    }

    public void setPaymentMode(PaymentMode paymentMode) {
        this.paymentMode = paymentMode;
    }

    public ParcelStatus getStatus() {
        return status;
    }

    public void setStatus(ParcelStatus status) {
        this.status = status;
    }

    public String getDeliveryBoy() {
        return deliveryBoy;
    }

    public void setDeliveryBoy(String deliveryBoy) {
        this.deliveryBoy = deliveryBoy;
    }

    public LocalDateTime getBookedDate() {
        return bookedDate;
    }

    public void setBookedDate(LocalDateTime bookedDate) {
        this.bookedDate = bookedDate;
    }

    public LocalDate getDeliveredDate() {
        return deliveredDate;
    }

    public void setDeliveredDate(LocalDate deliveredDate) {
        this.deliveredDate = deliveredDate;
    }

    public String getPhotoUrl() {
        return photoUrl;
    }

    public void setPhotoUrl(String photoUrl) {
        this.photoUrl = photoUrl;
    }

    public String getTrackingNumber() {
        return trackingNumber;
    }

    public void setTrackingNumber(String trackingNumber) {
        this.trackingNumber = trackingNumber;
    }

    public Long getCustomerId() {
        return customerId;
    }

    public void setCustomerId(Long customerId) {
        this.customerId = customerId;
    }

    public Long getCreatedByUserId() {
        return createdByUserId;
    }

    public void setCreatedByUserId(Long createdByUserId) {
        this.createdByUserId = createdByUserId;
    }

    public Long getAreaId() {
        return areaId;
    }

    public void setAreaId(Long areaId) {
        this.areaId = areaId;
    }

    public BigDecimal getUnitPricePerBox() {
        return unitPricePerBox;
    }

    public void setUnitPricePerBox(BigDecimal unitPricePerBox) {
        this.unitPricePerBox = unitPricePerBox;
    }

    public BigDecimal getPaidAmount() {
        return paidAmount;
    }

    public void setPaidAmount(BigDecimal paidAmount) {
        this.paidAmount = paidAmount;
    }

    public String getCancelledReason() {
        return cancelledReason;
    }

    public void setCancelledReason(String cancelledReason) {
        this.cancelledReason = cancelledReason;
    }

    public LocalDateTime getCancelledAt() {
        return cancelledAt;
    }

    public void setCancelledAt(LocalDateTime cancelledAt) {
        this.cancelledAt = cancelledAt;
    }

    public String getCancelledBy() {
        return cancelledBy;
    }

    public void setCancelledBy(String cancelledBy) {
        this.cancelledBy = cancelledBy;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public LocalDate getScheduledDeliveryDate() {
        return scheduledDeliveryDate;
    }

    public void setScheduledDeliveryDate(LocalDate scheduledDeliveryDate) {
        this.scheduledDeliveryDate = scheduledDeliveryDate;
    }

    public CollectionStatus getCollectionStatus() {
        return collectionStatus;
    }

    public void setCollectionStatus(CollectionStatus collectionStatus) {
        this.collectionStatus = collectionStatus;
    }

    public LocalDateTime getDeliveryTimestamp() {
        return deliveryTimestamp;
    }

    public void setDeliveryTimestamp(LocalDateTime deliveryTimestamp) {
        this.deliveryTimestamp = deliveryTimestamp;
    }

    public String getFailureReason() {
        return failureReason;
    }

    public void setFailureReason(String failureReason) {
        this.failureReason = failureReason;
    }

    public String getBookedByName() {
        return bookedByName;
    }

    public void setBookedByName(String bookedByName) {
        this.bookedByName = bookedByName;
    }

    public Long getAssignedStaffUserId() {
        return assignedStaffUserId;
    }

    public void setAssignedStaffUserId(Long assignedStaffUserId) {
        this.assignedStaffUserId = assignedStaffUserId;
    }

    public Integer getRescheduleCount() {
        return rescheduleCount;
    }

    public void setRescheduleCount(Integer rescheduleCount) {
        this.rescheduleCount = rescheduleCount;
    }

    public String getReturnReason() {
        return returnReason;
    }

    public void setReturnReason(String returnReason) {
        this.returnReason = returnReason;
    }

    public String getReturnRequestedBy() {
        return returnRequestedBy;
    }

    public void setReturnRequestedBy(String returnRequestedBy) {
        this.returnRequestedBy = returnRequestedBy;
    }

    public LocalDateTime getReturnRequestedAt() {
        return returnRequestedAt;
    }

    public void setReturnRequestedAt(LocalDateTime returnRequestedAt) {
        this.returnRequestedAt = returnRequestedAt;
    }

    public String getReturnReviewedBy() {
        return returnReviewedBy;
    }

    public void setReturnReviewedBy(String returnReviewedBy) {
        this.returnReviewedBy = returnReviewedBy;
    }

    public LocalDateTime getReturnReviewedAt() {
        return returnReviewedAt;
    }

    public void setReturnReviewedAt(LocalDateTime returnReviewedAt) {
        this.returnReviewedAt = returnReviewedAt;
    }

    public String getReturnRejectionReason() {
        return returnRejectionReason;
    }

    public void setReturnRejectionReason(String returnRejectionReason) {
        this.returnRejectionReason = returnRejectionReason;
    }
}
