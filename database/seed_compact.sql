-- FOOD_DELIVERY_DB Compact Report Seed (Exact 9 Orders / 141 Rows)
USE FOOD_DELIVERY_DB;

-- 1. CUSTOMER (6 rows)
INSERT INTO CUSTOMER (customer_id, first_name, last_name, dob, age, email, password_hash, registration_date) VALUES
(1, 'Priya', 'Raman', '1999-04-12', 27, 'priya.raman@example.com', '$2b$10$compactHashPriya000000000000000000000000000001', '2026-09-10 10:15:00'),
(2, 'Arjun', 'Mehta', '1997-08-25', 29, 'arjun.mehta@example.com', '$2b$10$compactHashArjun000000000000000000000000000002', '2026-09-14 14:20:00'),
(3, 'Kavya', 'Nair', '2001-01-19', 25, 'kavya.nair@example.com', '$2b$10$compactHashKavya000000000000000000000000000003', '2026-09-18 11:05:00'),
(4, 'Rohan', 'Iyer', '1995-11-03', 31, 'rohan.iyer@example.com', '$2b$10$compactHashRohan000000000000000000000000000004', '2026-09-22 18:40:00'),
(5, 'Sneha', 'Krishnan', '2000-06-30', 26, 'sneha.k@example.com', '$2b$10$compactHashSneha000000000000000000000000000005', '2026-10-01 09:30:00'),
(6, 'Vikram', 'Reddy', '1994-03-14', 32, 'vikram.reddy@example.com', '$2b$10$compactHashVikram000000000000000000000000000006', '2026-10-05 16:50:00');

-- 2. CUSTOMER_PHONE (9 rows)
INSERT INTO CUSTOMER_PHONE (customer_id, phone_number) VALUES
(1, '9841012345'),
(1, '9841099887'),
(2, '9840123456'),
(3, '9840234567'),
(3, '9840234568'),
(4, '9840345678'),
(5, '9840456789'),
(5, '9840456790'),
(6, '9840567890');

-- 3. ADDRESS (8 rows)
INSERT INTO ADDRESS (address_id, customer_id, street, city, pincode, address_type) VALUES
(1, 1, '12, Lake View Road, Kodambakkam', 'Chennai', '600024', 'HOME'),
(2, 2, '8, Gandhi Street, Adyar', 'Chennai', '600020', 'HOME'),
(3, 1, '45, Mount Road, Guindy', 'Chennai', '600032', 'WORK'),
(4, 3, '21, 4th Main Road, Anna Nagar', 'Chennai', '600040', 'HOME'),
(5, 4, '77, OMR IT Corridor, Thoraipakkam', 'Chennai', '600097', 'WORK'),
(6, 5, '14, Velachery Bypass Road', 'Chennai', '600042', 'HOME'),
(7, 6, '9, Cathedral Road, Gopalapuram', 'Chennai', '600086', 'HOME'),
(8, 4, '33, Besant Avenue, Besant Nagar', 'Chennai', '600090', 'HOME');

-- 4. RESTAURANT (5 rows)
INSERT INTO RESTAURANT (restaurant_id, restaurant_name, location, contact_number, opening_time, closing_time, rating, is_active) VALUES
(1, 'Saravana Spice Kitchen', 'Adyar, Chennai', '4424412345', '07:00:00', '22:30:00', 4.5, TRUE),
(2, 'Dragon Wok', 'T. Nagar, Chennai', '4424334455', '11:00:00', '23:00:00', 4.0, TRUE),
(3, 'Biryani Darbar', 'Anna Nagar, Chennai', '4426219900', '11:30:00', '23:30:00', 4.5, TRUE),
(4, 'Crust & Crumb Pizzeria', 'Velachery, Chennai', '4422437788', '10:00:00', '23:00:00', 4.0, TRUE),
(5, 'Green Bowl Salads', 'Nungambakkam, Chennai', '4428275566', '08:00:00', '21:00:00', NULL, FALSE);

-- 5. RESTAURANT_CUISINE (9 rows)
INSERT INTO RESTAURANT_CUISINE (restaurant_id, cuisine_type) VALUES
(1, 'South Indian'),
(1, 'Beverages'),
(2, 'Chinese'),
(2, 'Asian Fusion'),
(3, 'Hyderabadi'),
(3, 'North Indian'),
(4, 'Italian'),
(4, 'Fast Food'),
(5, 'Healthy Food');

-- 6. FOOD_ITEM (12 rows)
INSERT INTO FOOD_ITEM (item_id, restaurant_id, item_name, description, price, category, is_veg, availability_status) VALUES
(1, 1, 'Masala Dosa', 'Crispy fermented crepe stuffed with spiced potato masala', 90.00, 'BREAKFAST', TRUE, 'AVAILABLE'),
(2, 1, 'Filter Coffee', 'Traditional brass-davara Chennai degree filter coffee', 40.00, 'BEVERAGE', TRUE, 'AVAILABLE'),
(3, 2, 'Veg Manchurian', 'Crisp vegetable dumplings tossed in garlic-soy glaze', 150.00, 'STARTER', TRUE, 'AVAILABLE'),
(4, 2, 'Chicken Hakka Noodles', 'Wok-tossed noodles with shredded chicken and scallions', 190.00, 'MAIN_COURSE', FALSE, 'AVAILABLE'),
(5, 1, 'Ghee Pongal', 'Rich moong-dal rice tempered with cashews and black pepper', 85.00, 'BREAKFAST', TRUE, 'AVAILABLE'),
(6, 2, 'Chilli Paneer', 'Cottage cheese cubes sauteed with bell peppers and chillies', 180.00, 'STARTER', TRUE, 'OUT_OF_STOCK'),
(7, 3, 'Hyderabadi Chicken Biryani', 'Slow-cooked saffron basmati rice layered with spiced chicken', 280.00, 'MAIN_COURSE', FALSE, 'AVAILABLE'),
(8, 3, 'Paneer Tikka Biryani', 'Char-grilled paneer cubes layered in aromatic dum biryani', 240.00, 'MAIN_COURSE', TRUE, 'AVAILABLE'),
(9, 3, 'Double Ka Meetha', 'Saffron bread pudding garnished with roasted pistachios', 110.00, 'DESSERT', TRUE, 'AVAILABLE'),
(10, 4, 'Margherita Pizza', 'Hand-stretched crust with San Marzano sauce and mozzarella', 260.00, 'MAIN_COURSE', TRUE, 'AVAILABLE'),
(11, 4, 'Garlic Breadsticks', 'Oven-baked herb butter breadsticks with marinara dip', 120.00, 'STARTER', TRUE, 'AVAILABLE'),
(12, 5, 'Quinoa Avocado Bowl', 'Organic quinoa greens with avocado and citrus vinaigrette', 220.00, 'MAIN_COURSE', TRUE, 'UNAVAILABLE');

-- 7. DELIVERY_PARTNER (5 rows)
INSERT INTO DELIVERY_PARTNER (delivery_partner_id, partner_name, phone_number, vehicle_number, availability_status) VALUES
(1, 'Ramesh Kumar', '9500011111', 'TN09AB1234', 'AVAILABLE'),
(2, 'Suresh Babu', '9500022222', 'TN10CD5678', 'BUSY'),
(3, 'Karthik Subramanian', '9500033333', 'TN07EF9012', 'AVAILABLE'),
(4, 'Deepak Raj', '9500044444', 'TN01GH3456', 'BUSY'),
(5, 'Manoj Verma', '9500055555', 'TN22JK7890', 'OFFLINE');

-- 8. ORDERS (9 rows)
INSERT INTO ORDERS (order_id, customer_id, restaurant_id, address_id, order_date, delivery_fee, total_amount, order_status, estimated_delivery_time) VALUES
(1, 1, 1, 1, '2026-10-28 08:15:00', 30.00, 250.00, 'DELIVERED', '2026-10-28 08:55:00'),
(2, 2, 2, 2, '2026-11-30 12:30:00', 30.00, 370.00, 'OUT_FOR_DELIVERY', '2026-11-30 13:15:00'),
(3, 3, 3, 4, '2026-11-05 13:10:00', 40.00, 710.00, 'DELIVERED', '2026-11-05 13:55:00'),
(4, 4, 4, 5, '2026-11-12 19:20:00', 35.00, 535.00, 'DELIVERED', '2026-11-12 20:05:00'),
(5, 5, 3, 6, '2026-11-18 20:00:00', 40.00, 740.00, 'DELIVERED', '2026-11-18 20:45:00'),
(6, 1, 1, 3, '2026-11-24 09:00:00', 25.00, 275.00, 'DELIVERED', '2026-11-24 09:40:00'),
(7, 6, 2, 7, '2026-11-26 19:30:00', 30.00, 560.00, 'DELIVERED', '2026-11-26 20:15:00'),
(8, 2, 4, 2, '2026-12-02 18:10:00', 35.00, 295.00, 'CANCELLED', '2026-12-02 18:55:00'),
(9, 4, 3, 8, '2026-12-07 20:15:00', 40.00, 560.00, 'PREPARING', '2026-12-07 21:00:00');

-- 9. ORDER_ITEMS (17 rows)
INSERT INTO ORDER_ITEMS (order_item_id, order_id, item_id, quantity, unit_price, subtotal) VALUES
(1, 1, 1, 2, 90.00, 180.00),
(2, 1, 2, 1, 40.00, 40.00),
(3, 2, 3, 1, 150.00, 150.00),
(4, 2, 4, 1, 190.00, 190.00),
(5, 3, 7, 2, 280.00, 560.00),
(6, 3, 9, 1, 110.00, 110.00),
(7, 4, 10, 1, 260.00, 260.00),
(8, 4, 11, 2, 120.00, 240.00),
(9, 5, 8, 2, 240.00, 480.00),
(10, 5, 9, 2, 110.00, 220.00),
(11, 6, 5, 2, 85.00, 170.00),
(12, 6, 2, 2, 40.00, 80.00),
(13, 7, 4, 2, 190.00, 380.00),
(14, 7, 3, 1, 150.00, 150.00),
(15, 8, 10, 1, 260.00, 260.00),
(16, 9, 7, 1, 280.00, 280.00),
(17, 9, 8, 1, 240.00, 240.00);

-- 10. PAYMENT (9 rows)
INSERT INTO PAYMENT (payment_id, order_id, payment_method, payment_status, transaction_id, payment_date, amount) VALUES
(1, 1, 'UPI', 'SUCCESS', 'TXN-20261028-0001', '2026-10-28 08:15:12', 250.00),
(2, 2, 'CARD', 'SUCCESS', 'TXN-20261130-0002', '2026-11-30 12:30:18', 370.00),
(3, 3, 'UPI', 'SUCCESS', 'TXN-20261105-0003', '2026-11-05 13:10:09', 710.00),
(4, 4, 'WALLET', 'SUCCESS', 'TXN-20261112-0004', '2026-11-12 19:20:14', 535.00),
(5, 5, 'UPI', 'SUCCESS', 'TXN-20261118-0005', '2026-11-18 20:00:20', 740.00),
(6, 6, 'UPI', 'SUCCESS', 'TXN-20261124-0006', '2026-11-24 09:00:11', 275.00),
(7, 7, 'CARD', 'SUCCESS', 'TXN-20261126-0007', '2026-11-26 19:30:22', 560.00),
(8, 8, 'CARD', 'FAILED', 'TXN-20261202-0008', '2026-12-02 18:10:15', 295.00),
(9, 9, 'COD', 'PENDING', 'TXN-20261207-0009', '2026-12-07 20:15:05', 560.00);

-- 11. ORDER_STATUS_HISTORY (21 rows)
INSERT INTO ORDER_STATUS_HISTORY (history_id, order_id, previous_status, current_status, updated_at) VALUES
(1, 1, NULL, 'PLACED', '2026-10-28 08:15:00'),
(2, 1, 'PLACED', 'CONFIRMED', '2026-10-28 08:17:00'),
(3, 1, 'CONFIRMED', 'PREPARING', '2026-10-28 08:20:00'),
(4, 1, 'PREPARING', 'READY_FOR_PICKUP', '2026-10-28 08:30:00'),
(5, 1, 'READY_FOR_PICKUP', 'PICKED_UP', '2026-10-28 08:35:00'),
(6, 1, 'PICKED_UP', 'OUT_FOR_DELIVERY', '2026-10-28 08:41:00'),
(7, 1, 'OUT_FOR_DELIVERY', 'DELIVERED', '2026-10-28 08:52:00'),
(8, 2, NULL, 'PLACED', '2026-11-30 12:30:00'),
(9, 2, 'PLACED', 'CONFIRMED', '2026-11-30 12:32:00'),
(10, 2, 'CONFIRMED', 'PREPARING', '2026-11-30 12:36:00'),
(11, 2, 'PREPARING', 'PICKED_UP', '2026-11-30 12:46:00'),
(12, 2, 'PICKED_UP', 'OUT_FOR_DELIVERY', '2026-11-30 12:52:00'),
(13, 5, NULL, 'PLACED', '2026-11-18 20:00:00'),
(14, 5, 'PLACED', 'CONFIRMED', '2026-11-18 20:03:00'),
(15, 5, 'CONFIRMED', 'PREPARING', '2026-11-18 20:10:00'),
(16, 5, 'PREPARING', 'OUT_FOR_DELIVERY', '2026-11-18 20:26:00'),
(17, 5, 'OUT_FOR_DELIVERY', 'DELIVERED', '2026-11-18 20:44:00'),
(18, 8, NULL, 'PLACED', '2026-12-02 18:10:00'),
(19, 8, 'PLACED', 'CANCELLED', '2026-12-02 18:12:00'),
(20, 9, NULL, 'PLACED', '2026-12-07 20:15:00'),
(21, 9, 'PLACED', 'PREPARING', '2026-12-07 20:19:00');

-- 12. DELIVERY_TRACKING (15 rows)
INSERT INTO DELIVERY_TRACKING (tracking_id, order_id, delivery_partner_id, current_location, latitude, longitude, tracking_status, last_updated) VALUES
(1, 1, 1, 'Adyar Main Road, Chennai', 13.006700, 80.254500, 'ASSIGNED', '2026-10-28 08:30:00'),
(2, 1, 1, 'Saidapet Bridge, Chennai', 13.021300, 80.228100, 'PICKED_UP', '2026-10-28 08:36:00'),
(3, 1, 1, 'Lake View Road, Kodambakkam', 13.052400, 80.220600, 'DELIVERED', '2026-10-28 08:52:00'),
(4, 2, 2, 'Usman Road, T. Nagar', 13.041800, 80.234100, 'ASSIGNED', '2026-11-30 12:42:00'),
(5, 2, 2, 'Nandanam Signal, Anna Salai', 13.030800, 80.240500, 'PICKED_UP', '2026-11-30 12:47:00'),
(6, 2, 2, 'Sardar Patel Road, Adyar', 13.009100, 80.247800, 'IN_TRANSIT', '2026-11-30 12:58:00'),
(7, 3, 3, '2nd Avenue, Anna Nagar', 13.085000, 80.210100, 'ASSIGNED', '2026-11-05 13:28:00'),
(8, 3, 3, '4th Main Road, Anna Nagar', 13.086200, 80.211800, 'DELIVERED', '2026-11-05 13:51:00'),
(9, 4, 1, 'OMR IT Corridor, Thoraipakkam', 12.939500, 80.236100, 'DELIVERED', '2026-11-12 20:01:00'),
(10, 5, 4, 'Velachery Station Road', 12.979100, 80.220800, 'IN_TRANSIT', '2026-11-18 20:32:00'),
(11, 5, 4, 'Velachery Main Rd (300m off target)', 12.976200, 80.218900, 'DELIVERED', '2026-11-18 20:44:00'),
(12, 6, 3, 'Adyar Depot Junction', 13.005200, 80.251200, 'PICKED_UP', '2026-11-24 09:20:00'),
(13, 6, 3, 'Mount Road, Guindy', 13.007800, 80.213400, 'DELIVERED', '2026-11-24 09:38:00'),
(14, 7, 1, 'T. Nagar Bus Terminus', 13.040200, 80.233500, 'ASSIGNED', '2026-11-26 19:45:00'),
(15, 7, 1, 'Cathedral Road, Gopalapuram', 13.048800, 80.255400, 'DELIVERED', '2026-11-26 20:11:00');

-- 13. DELIVERY_VERIFICATION (6 rows)
INSERT INTO DELIVERY_VERIFICATION (verification_id, tracking_id, otp_code, proof_photo_url, delivered_lat, delivered_lng, address_match_status, verified_at) VALUES
(1, 3, '4821', 'https://cdn.pulsebite.local/proof/ord-1.jpg', 13.052450, 80.220650, 'MATCHED', '2026-10-28 08:52:10'),
(2, 8, '7390', 'https://cdn.pulsebite.local/proof/ord-3.jpg', 13.086220, 80.211820, 'MATCHED', '2026-11-05 13:51:15'),
(3, 9, '1954', 'https://cdn.pulsebite.local/proof/ord-4.jpg', 12.939540, 80.236120, 'MATCHED', '2026-11-12 20:01:20'),
(4, 11, NULL, 'https://cdn.pulsebite.local/proof/ord-5-mismatch.jpg', 12.976200, 80.218900, 'MISMATCH', '2026-11-18 20:44:12'),
(5, 13, '6602', 'https://cdn.pulsebite.local/proof/ord-6.jpg', 13.007820, 80.213440, 'MATCHED', '2026-11-24 09:38:05'),
(6, 15, '3147', 'https://cdn.pulsebite.local/proof/ord-7.jpg', 13.048830, 80.255410, 'MATCHED', '2026-11-26 20:11:18');

-- 14. FEEDBACK (6 rows)
INSERT INTO FEEDBACK (feedback_id, order_id, rating, comments, delivery_rating, submitted_at) VALUES
(1, 1, 5, 'Hot masala dosa and authentic filter coffee delivered right on time.', 5, '2026-10-28 09:15:00'),
(2, 3, 5, 'Fragrant biryani with generous portions.', 4, '2026-11-05 14:20:00'),
(3, 4, 4, 'Pizza arrived warm; breadsticks were crisp.', 4, '2026-11-12 20:30:00'),
(4, 5, 4, 'Food tasted great, but rider left package 300m away without OTP.', 1, '2026-11-18 21:05:00'),
(5, 6, 4, 'Great breakfast packaging and quick morning delivery.', 5, '2026-11-24 10:00:00'),
(6, 7, 4, 'Good noodles and Manchurian combo.', 5, '2026-11-26 20:45:00');

-- 15. COMPLAINT (4 rows)
INSERT INTO COMPLAINT (complaint_id, order_id, issue_type, description, complaint_status, created_at, resolved_at) VALUES
(1, 5, 'WRONG_ADDRESS', 'Drop recorded 300m off target on Velachery Main Rd without customer OTP verification.', 'RESOLVED', '2026-11-18 20:55:00', '2026-11-18 22:10:00'),
(2, 4, 'LATE_DELIVERY', 'Order arrived 12 minutes past promised window during evening rush.', 'RESOLVED', '2026-11-12 20:15:00', '2026-11-12 21:00:00'),
(3, 8, 'PAYMENT_ISSUE', 'Card authorization failed and customer needs confirmation that hold was released.', 'IN_PROGRESS', '2026-12-02 18:20:00', NULL),
(4, 2, 'DELAY_ALERT', 'Traffic congestion near Sardar Patel Road delaying lunch delivery.', 'OPEN', '2026-11-30 13:05:00', NULL);
