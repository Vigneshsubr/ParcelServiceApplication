package com.ammu.parcelservice.repository;

import com.ammu.parcelservice.entity.Parcel;
import com.ammu.parcelservice.entity.ParcelStatus;
import com.ammu.parcelservice.entity.PaymentType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA repository for {@link Parcel}.
 */
public interface ParcelRepository extends JpaRepository<Parcel, String> {

    @Query("""
            SELECT p FROM Parcel p
            WHERE (:status IS NULL OR p.status = :status)
              AND (:area IS NULL OR LOWER(p.area) LIKE LOWER(CONCAT('%', :area, '%')))
              AND (:deliveryBoy IS NULL OR LOWER(p.deliveryBoy) LIKE LOWER(CONCAT('%', :deliveryBoy, '%')))
              AND (:startDateTime IS NULL OR (p.bookedDate >= :startDateTime AND p.bookedDate < :endDateTime))
            ORDER BY p.bookedDate DESC, p.parcelNo DESC
            """)
    List<Parcel> findFiltered(
            @Param("status") ParcelStatus status,
            @Param("area") String area,
            @Param("deliveryBoy") String deliveryBoy,
            @Param("startDateTime") LocalDateTime startDateTime,
            @Param("endDateTime") LocalDateTime endDateTime
    );

    @Query("SELECT p.parcelNo FROM Parcel p")
    List<String> findAllParcelNos();

    @Query("""
            SELECT p FROM Parcel p
            WHERE (p.bookedDate >= :startDateTime AND p.bookedDate < :endDateTime)
               OR p.deliveredDate = :deliveredDate
            """)
    List<Parcel> findForDailyReport(
            @Param("startDateTime") LocalDateTime startDateTime,
            @Param("endDateTime") LocalDateTime endDateTime,
            @Param("deliveredDate") LocalDate deliveredDate
    );

    List<Parcel> findByPaymentTypeAndPaymentModeIsNullAndStatusNot(PaymentType paymentType, ParcelStatus excludedStatus);

    List<Parcel> findByStatusNotOrderByBookedDateDescParcelNoDesc(ParcelStatus excludedStatus);

    long countByShopNameIgnoreCaseOrDeliveryShopIgnoreCase(String shopName, String deliveryShop);

    Optional<Parcel> findByParcelNoIgnoreCaseOrTrackingNumberIgnoreCase(String parcelNo, String trackingNumber);

    List<Parcel> findAllByOrderByBookedDateDescParcelNoDesc();

    @Query("""
            SELECT p FROM Parcel p
            WHERE p.customerId = :customerId
               OR (:phone IS NOT NULL AND p.senderPhone = :phone)
               OR p.createdByUserId = :userId
            ORDER BY p.bookedDate DESC, p.parcelNo DESC
            """)
    List<Parcel> findForCustomerScope(
            @Param("customerId") Long customerId,
            @Param("phone") String phone,
            @Param("userId") Long userId
    );
}
