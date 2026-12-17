INSERT IGNORE INTO parcel (
    parcel_no, shop_name, brought_by, sender_mobile, receiver_addr, area, box_count,
    amount, payment_type, payment_mode, status, delivery_boy, booked_date, delivered_date
) VALUES
('P001', 'Sri Murugan Textiles', 'Shop', '9876543210', '12, Gandhi Street', 'Ammapet', 1, 150.00, 'TOPAY', 'CASH', 'DELIVERED', 'Ravi', '2026-12-14', '2026-12-14'),
('P002', 'Kumar Stores', 'Mani', '9876543211', '45, Car Street', 'Shevapet', 2, 100.00, 'PAID', 'UPI', 'DELIVERED', 'Suresh', '2026-12-14', '2026-12-14'),
('P003', 'Lakshmi Traders', 'Shop', '9876543212', '7, Nehru Nagar', 'Hasthampatti', 1, 200.00, 'ACCOUNT', NULL, 'DELIVERED', 'Ravi', '2026-12-14', '2026-12-15'),
('P004', 'Anbu Electricals', 'Selvam', '9876543213', '3/21, Main Road', 'Suramangalam', 3, 180.00, 'TOPAY', 'UPI', 'DELIVERED', 'Suresh', '2026-12-15', '2026-12-15'),
('P005', 'Sri Murugan Textiles', 'Shop', '9876543210', '88, Bazaar Street', 'Gugai', 1, 120.00, 'PAID', 'CASH', 'DELIVERED', 'Ravi', '2026-12-15', '2026-12-15'),
('P006', 'Kumar Stores', 'Shop', '9876543211', '19, Anna Nagar', 'Fairlands', 2, 250.00, 'TOPAY', NULL, 'RETURNED', 'Suresh', '2026-12-15', NULL),
('P007', 'Velan Hardware', 'Mani', '9876543214', '5, Temple Street', 'Ammapet', 1, 300.00, 'ACCOUNT', NULL, 'OUT', 'Ravi', '2026-12-16', NULL),
('P008', 'Lakshmi Traders', 'Shop', '9876543212', '62, Lake View Road', 'Hasthampatti', 2, 140.00, 'TOPAY', NULL, 'OUT', 'Suresh', '2026-12-16', NULL),
('P009', 'Anbu Electricals', 'Selvam', '9876543213', '27, School Street', 'Shevapet', 1, 90.00, 'PAID', 'CASH', 'BOOKED', NULL, '2026-12-16', NULL),
('P010', 'Velan Hardware', 'Shop', '9876543214', '14, Market Road', 'Gugai', 4, 220.00, 'TOPAY', NULL, 'BOOKED', NULL, '2026-12-16', NULL);

INSERT IGNORE INTO shop (name, phone, area, address) VALUES
('Sri Murugan Textiles', '9876543210', 'Ammapet', '12, Bazaar Main Road, Ammapet'),
('Kumar Stores', '9876543211', 'Shevapet', '45, Car Street, Shevapet'),
('Lakshmi Traders', '9876543212', 'Hasthampatti', '7, Nehru Nagar, Hasthampatti'),
('Anbu Electricals', '9876543213', 'Suramangalam', '3/21, Main Road, Suramangalam'),
('Velan Hardware', '9876543214', 'Gugai', '14, Market Road, Gugai');

INSERT IGNORE INTO shop (name, phone, area, address)
SELECT p.shop_name, MAX(p.sender_mobile), MAX(p.area), MAX(p.receiver_addr)
FROM parcel p
WHERE p.shop_name IS NOT NULL AND TRIM(p.shop_name) <> ''
GROUP BY p.shop_name;

INSERT IGNORE INTO route (name, driver_name, vehicle_no) VALUES
('Route 1', 'Ravi', 'TN-30-A-1021'),
('Route 2', 'Suresh', 'TN-30-B-4410');

INSERT IGNORE INTO route_stop (route_id, area_name, stop_order)
SELECT r.id, v.area_name, v.stop_order
FROM route r
JOIN (
    SELECT 'Route 1' AS route_name, 'Omalur' AS area_name, 1 AS stop_order
    UNION ALL SELECT 'Route 1', 'Kadayampatti', 2
    UNION ALL SELECT 'Route 1', 'Pannapatti', 3
    UNION ALL SELECT 'Route 1', 'Chinna Tirupathi', 4
    UNION ALL SELECT 'Route 2', 'Tharamangalam', 1
) v ON r.name = v.route_name;
