-- FOOD_DELIVERY_DB Standard Demo Seed (36 Orders / Preserves IDs 1-9 from seed_compact.sql)
-- Executed AFTER seed_compact.sql by setupDb.js

USE FOOD_DELIVERY_DB;

-- Additional Customers (IDs 7-18)
INSERT INTO CUSTOMER (customer_id, first_name, last_name, dob, age, email, password_hash, registration_date) VALUES
(7, 'Ananya', 'Subramanian', '1998-05-11', 28, 'ananya.s@example.com', '$2b$10$largeHashCustomer000000000000000000000000000007', '2026-10-08 11:20:00'),
(8, 'Siddharth', 'Menon', '1993-09-22', 33, 'siddharth.m@example.com', '$2b$10$largeHashCustomer000000000000000000000000000008', '2026-10-10 15:10:00'),
(9, 'Divya', 'Venkatesh', '2002-02-17', 24, 'divya.v@example.com', '$2b$10$largeHashCustomer000000000000000000000000000009', '2026-10-12 09:45:00'),
(10, 'Aditya', 'Rao', '1996-12-05', 30, 'aditya.rao@example.com', '$2b$10$largeHashCustomer000000000000000000000000000010', '2026-10-15 19:00:00'),
(11, 'Meera', 'Sundaram', '1999-07-28', 27, 'meera.s@example.com', '$2b$10$largeHashCustomer000000000000000000000000000011', '2026-10-19 12:30:00'),
(12, 'Karan', 'Malhotra', '1991-04-09', 35, 'karan.m@example.com', '$2b$10$largeHashCustomer000000000000000000000000000012', '2026-10-21 17:40:00'),
(13, 'Nandini', 'Balaji', '2000-10-14', 26, 'nandini.b@example.com', '$2b$10$largeHashCustomer000000000000000000000000000013', '2026-10-25 10:15:00'),
(14, 'Varun', 'Krishnamurthy', '1994-06-03', 32, 'varun.k@example.com', '$2b$10$largeHashCustomer000000000000000000000000000014', '2026-10-29 14:50:00'),
(15, 'Pooja', 'Natarajan', '1997-01-27', 29, 'pooja.n@example.com', '$2b$10$largeHashCustomer000000000000000000000000000015', '2026-11-01 11:10:00'),
(16, 'Harish', 'Gopal', '1992-08-19', 34, 'harish.g@example.com', '$2b$10$largeHashCustomer000000000000000000000000000016', '2026-11-04 16:05:00'),
(17, 'Shruti', 'Chandrasekhar', '2001-03-08', 25, 'shruti.c@example.com', '$2b$10$largeHashCustomer000000000000000000000000000017', '2026-11-07 18:25:00'),
(18, 'Nikhil', 'Bhat', '1995-11-30', 31, 'nikhil.bhat@example.com', '$2b$10$largeHashCustomer000000000000000000000000000018', '2026-11-10 20:00:00');

-- Additional Customer Phones
INSERT INTO CUSTOMER_PHONE (customer_id, phone_number) VALUES
(7, '9841100007'), (7, '9841100107'),
(8, '9841100008'),
(9, '9841100009'), (9, '9841100109'),
(10, '9841100010'),
(11, '9841100011'), (11, '9841100111'),
(12, '9841100012'),
(13, '9841100013'),
(14, '9841100014'), (14, '9841100114'),
(15, '9841100015'),
(16, '9841100016'), (16, '9841100116'),
(17, '9841100017'),
(18, '9841100018');

-- Additional Addresses (IDs 9-24)
INSERT INTO ADDRESS (address_id, customer_id, street, city, pincode, address_type) VALUES
(9, 7, '19, Luz Church Road, Mylapore', 'Chennai', '600004', 'HOME'),
(10, 8, '42, TTK Road, Alwarpet', 'Chennai', '600018', 'HOME'),
(11, 9, '5, Khader Nawaz Khan Rd, Nungambakkam', 'Chennai', '600034', 'WORK'),
(12, 10, '104, Poonamallee High Rd, Kilpauk', 'Chennai', '600010', 'HOME'),
(13, 11, '28, East Coast Road, Thiruvanmiyur', 'Chennai', '600041', 'HOME'),
(14, 12, '63, Rajiv Gandhi Salai, Perungudi', 'Chennai', '600096', 'WORK'),
(15, 13, '11, Mount Poonamallee Rd, Porur', 'Chennai', '600116', 'HOME'),
(16, 14, '88, GST Road, Tambaram', 'Chennai', '600045', 'HOME'),
(17, 15, '16, Elcot Avenue, Sholinganallur', 'Chennai', '600119', 'WORK'),
(18, 16, '22, North Usman Road, T. Nagar', 'Chennai', '600017', 'HOME'),
(19, 17, '7, Kalakshetra Road, Thiruvanmiyur', 'Chennai', '600041', 'HOME'),
(20, 18, '54, Cenotaph Road, Alwarpet', 'Chennai', '600018', 'WORK'),
(21, 7, '101, Tidel Park Link Rd, Thoraipakkam', 'Chennai', '600097', 'WORK'),
(22, 10, '3, Harrington Road, Kilpauk', 'Chennai', '600010', 'OTHER'),
(23, 12, '40, Lattice Bridge Rd, Adyar', 'Chennai', '600020', 'HOME'),
(24, 15, '25, 2nd Main Road, Anna Nagar', 'Chennai', '600040', 'HOME');

-- Additional Restaurants (IDs 6-9, total 9)
INSERT INTO RESTAURANT (restaurant_id, restaurant_name, location, contact_number, opening_time, closing_time, rating, is_active) VALUES
(6, 'Mylapore Filter House', 'Mylapore, Chennai', '4424641122', '06:30:00', '22:00:00', 4.6, TRUE),
(7, 'Marina Coastal Grill', 'Besant Nagar, Chennai', '4424913344', '12:00:00', '23:30:00', 4.3, TRUE),
(8, 'Copper Chimney Express', 'Alwarpet, Chennai', '4424325566', '11:30:00', '23:00:00', 4.4, TRUE),
(9, 'OMR Tiffin Co.', 'Thoraipakkam, Chennai', '4424967788', '07:00:00', '22:30:00', 4.1, TRUE);

INSERT INTO RESTAURANT_CUISINE (restaurant_id, cuisine_type) VALUES
(6, 'South Indian'), (6, 'Breakfast'),
(7, 'Seafood'), (7, 'Coastal'),
(8, 'North Indian'), (8, 'Mughlai'),
(9, 'South Indian'), (9, 'Fast Food');

-- Additional Food Items (IDs 13-44, total 44)
INSERT INTO FOOD_ITEM (item_id, restaurant_id, item_name, description, price, category, is_veg, availability_status) VALUES
(13, 1, 'Rava Kesari', 'Ghee-roasted semolina dessert with saffron and cashews', 75.00, 'DESSERT', TRUE, 'AVAILABLE'),
(14, 1, 'Medhu Vada', 'Crisp lentil doughnuts served with sambar and coconut chutney', 65.00, 'BREAKFAST', TRUE, 'AVAILABLE'),
(15, 1, 'Mini Tiffin Combo', 'Idli, mini dosa, pongal, vada, and filter coffee', 165.00, 'COMBO', TRUE, 'AVAILABLE'),
(16, 2, 'Schezwan Fried Rice', 'Spicy wok-tossed rice with roasted garlic and veggies', 175.00, 'MAIN_COURSE', TRUE, 'AVAILABLE'),
(17, 2, 'Crispy Honey Chilli Chicken', 'Glazed crispy chicken strips with toasted sesame', 230.00, 'STARTER', FALSE, 'AVAILABLE'),
(18, 2, 'Hot & Sour Soup', 'Classic peppery mushroom and bamboo shoot broth', 115.00, 'STARTER', TRUE, 'AVAILABLE'),
(19, 3, 'Mutton Dum Biryani', 'Tender mutton slow-cooked with aged basmati and whole spices', 340.00, 'MAIN_COURSE', FALSE, 'AVAILABLE'),
(20, 3, 'Chicken 65', 'Spiced crispy boneless chicken bites with curry leaves', 220.00, 'STARTER', FALSE, 'AVAILABLE'),
(21, 3, 'Mirchi Ka Salan', 'Rich peanut-sesame gravy tempered with green chillies', 130.00, 'SIDE', TRUE, 'AVAILABLE'),
(22, 4, 'Pepperoni Feast Pizza', 'Wood-fired crust topped with smoky pepperoni and oregano', 340.00, 'MAIN_COURSE', FALSE, 'AVAILABLE'),
(23, 4, 'Pesto Pasta Alfredo', 'Penne tossed in creamy basil pesto and parmesan', 245.00, 'MAIN_COURSE', TRUE, 'AVAILABLE'),
(24, 4, 'Tiramisu Jar', 'Espresso-soaked savoiardi layered with mascarpone cream', 160.00, 'DESSERT', TRUE, 'AVAILABLE'),
(25, 5, 'Mediterranean Chickpea Salad', 'Herb-roasted chickpeas with feta, olives, and lemon', 210.00, 'MAIN_COURSE', TRUE, 'AVAILABLE'),
(26, 6, 'Podi Idli', 'Steamed rice cakes tossed in sesame-garlic gun powder', 95.00, 'BREAKFAST', TRUE, 'AVAILABLE'),
(27, 6, 'Adai Aviyal', 'Multi-lentil savoury crepe paired with coconut-veg aviyal', 135.00, 'MAIN_COURSE', TRUE, 'AVAILABLE'),
(28, 6, 'Rose Milk', 'Chilled Madurai-style rose syrup milk', 60.00, 'BEVERAGE', TRUE, 'AVAILABLE'),
(29, 6, 'Kuzhi Paniyaram', 'Crisp fermented dumplings tempered with mustard and curry leaves', 90.00, 'STARTER', TRUE, 'AVAILABLE'),
(30, 7, 'Tawa Seer Fish Fry', 'Marinated coastal seer fish pan-seared with curry leaves', 360.00, 'MAIN_COURSE', FALSE, 'AVAILABLE'),
(31, 7, 'Prawn Masala Roast', 'Tiger prawns tossed in caramelized onion-pepper masala', 330.00, 'STARTER', FALSE, 'AVAILABLE'),
(32, 7, 'Appam & Vegetable Stew', 'Lacy fermented rice hoppers with mild coconut stew', 180.00, 'MAIN_COURSE', TRUE, 'AVAILABLE'),
(33, 7, 'Elaneer Payasam', 'Chilled tender coconut kheer', 120.00, 'DESSERT', TRUE, 'AVAILABLE'),
(34, 8, 'Butter Chicken', 'Tandoori chicken simmered in velvety tomato-fenugreek gravy', 295.00, 'MAIN_COURSE', FALSE, 'AVAILABLE'),
(35, 8, 'Dal Makhani', 'Overnight-simmered black lentils finished with cream', 225.00, 'MAIN_COURSE', TRUE, 'AVAILABLE'),
(36, 8, 'Garlic Naan', 'Tandoor-baked leavened flatbread brushed with garlic butter', 65.00, 'BREAD', TRUE, 'AVAILABLE'),
(37, 8, 'Paneer Tikka Platter', 'Smoky char-grilled cottage cheese skewers with mint chutney', 250.00, 'STARTER', TRUE, 'AVAILABLE'),
(38, 9, 'Curd Rice Bowl', 'Tempered yogurt rice with pomegranate and mango pickle', 110.00, 'MAIN_COURSE', TRUE, 'AVAILABLE'),
(39, 9, 'Kothu Parotta', 'Shredded flaky parotta stir-fried with spicy salna', 155.00, 'MAIN_COURSE', TRUE, 'AVAILABLE'),
(40, 9, 'Chicken Kothu Parotta', 'Flaky parotta minced on iron griddle with egg and chicken', 210.00, 'MAIN_COURSE', FALSE, 'AVAILABLE'),
(41, 9, 'Jigarthanda', 'Madurai specialty almond-gum and reduced-milk cooler', 95.00, 'BEVERAGE', TRUE, 'AVAILABLE'),
(42, 6, 'Onion Rava Dosa', 'Lacy semolina crepe studded with caramelized onions', 115.00, 'BREAKFAST', TRUE, 'AVAILABLE'),
(43, 7, 'Crab Pepper Soup', 'Spiced coastal blue-crab broth', 165.00, 'STARTER', FALSE, 'OUT_OF_STOCK'),
(44, 8, 'Gulab Jamun', 'Warm khoya dumplings in cardamom rose syrup', 95.00, 'DESSERT', TRUE, 'AVAILABLE');

-- Additional Delivery Partners (IDs 6-10, total 10)
INSERT INTO DELIVERY_PARTNER (delivery_partner_id, partner_name, phone_number, vehicle_number, availability_status) VALUES
(6, 'Vigneshwaran S', '9500066666', 'TN04LM1122', 'AVAILABLE'),
(7, 'Aravind Kumar', '9500077777', 'TN11NP3344', 'BUSY'),
(8, 'Praveen Raj', '9500088888', 'TN02QR5566', 'AVAILABLE'),
(9, 'Senthil Nathan', '9500099999', 'TN06ST7788', 'BUSY'),
(10, 'Balaji Mohan', '9500010101', 'TN14UV9900', 'AVAILABLE');

-- Additional Orders (IDs 10-36, total 36)
INSERT INTO ORDERS (order_id, customer_id, restaurant_id, address_id, order_date, delivery_fee, total_amount, order_status, estimated_delivery_time) VALUES
(10, 7, 6, 9, '2026-11-15 08:20:00', 25.00, 255.00, 'DELIVERED', '2026-11-15 09:00:00'),
(11, 8, 8, 10, '2026-11-17 19:45:00', 35.00, 460.00, 'DELIVERED', '2026-11-17 20:30:00'),
(12, 9, 4, 11, '2026-11-19 13:05:00', 35.00, 440.00, 'DELIVERED', '2026-11-19 13:50:00'),
(13, 10, 3, 12, '2026-11-21 20:10:00', 40.00, 510.00, 'DELIVERED', '2026-11-21 20:55:00'),
(14, 11, 7, 13, '2026-11-23 12:40:00', 40.00, 580.00, 'DELIVERED', '2026-11-23 13:25:00'),
(15, 12, 9, 14, '2026-11-25 13:15:00', 30.00, 335.00, 'DELIVERED', '2026-11-25 13:55:00'),
(16, 13, 2, 15, '2026-11-27 19:35:00', 35.00, 440.00, 'DELIVERED', '2026-11-27 20:20:00'),
(17, 14, 1, 16, '2026-11-29 08:50:00', 30.00, 270.00, 'DELIVERED', '2026-11-29 09:30:00'),
(18, 15, 8, 17, '2026-12-01 20:20:00', 40.00, 585.00, 'DELIVERED', '2026-12-01 21:05:00'),
(19, 16, 6, 18, '2026-12-03 09:10:00', 25.00, 275.00, 'DELIVERED', '2026-12-03 09:50:00'),
(20, 17, 7, 19, '2026-12-04 19:50:00', 35.00, 545.00, 'DELIVERED', '2026-12-04 20:35:00'),
(21, 18, 3, 20, '2026-12-05 13:00:00', 40.00, 420.00, 'DELIVERED', '2026-12-05 13:45:00'),
(22, 7, 9, 21, '2026-12-06 12:45:00', 25.00, 330.00, 'DELIVERED', '2026-12-06 13:25:00'),
(23, 10, 4, 22, '2026-12-07 19:15:00', 35.00, 415.00, 'DELIVERED', '2026-12-07 20:00:00'),
(24, 12, 8, 23, '2026-12-08 20:30:00', 35.00, 420.00, 'DELIVERED', '2026-12-08 21:15:00'),
(25, 15, 3, 24, '2026-12-09 13:30:00', 35.00, 595.00, 'DELIVERED', '2026-12-09 14:15:00'),
(26, 8, 6, 10, '2026-12-10 08:40:00', 25.00, 245.00, 'DELIVERED', '2026-12-10 09:20:00'),
(27, 11, 7, 13, '2026-12-10 20:05:00', 35.00, 395.00, 'DELIVERED', '2026-12-10 20:50:00'),
(28, 13, 2, 15, '2026-12-11 19:40:00', 35.00, 360.00, 'DELIVERED', '2026-12-11 20:25:00'),
(29, 14, 9, 16, '2026-12-12 13:10:00', 30.00, 335.00, 'CANCELLED', '2026-12-12 13:55:00'),
(30, 16, 8, 18, '2026-12-13 20:15:00', 35.00, 395.00, 'DELIVERED', '2026-12-13 21:00:00'),
(31, 17, 1, 19, '2026-12-14 08:55:00', 30.00, 260.00, 'DELIVERED', '2026-12-14 09:35:00'),
(32, 18, 4, 20, '2026-12-14 19:55:00', 35.00, 440.00, 'OUT_FOR_DELIVERY', '2026-12-14 20:40:00'),
(33, 9, 3, 11, '2026-12-14 20:05:00', 40.00, 490.00, 'PICKED_UP', '2026-12-14 20:50:00'),
(34, 1, 6, 1, '2026-12-14 20:15:00', 25.00, 250.00, 'READY_FOR_PICKUP', '2026-12-14 20:55:00'),
(35, 3, 7, 4, '2026-12-14 20:25:00', 40.00, 580.00, 'CONFIRMED', '2026-12-14 21:10:00'),
(36, 5, 8, 6, '2026-12-14 20:32:00', 35.00, 510.00, 'PLACED', '2026-12-14 21:15:00');

-- Order Items for Orders 10-36
INSERT INTO ORDER_ITEMS (order_id, item_id, quantity, unit_price, subtotal) VALUES
(10, 26, 1, 95.00, 95.00), (10, 27, 1, 135.00, 135.00),
(11, 34, 1, 295.00, 295.00), (11, 36, 2, 65.00, 130.00),
(12, 23, 1, 245.00, 245.00), (12, 24, 1, 160.00, 160.00),
(13, 19, 1, 340.00, 340.00), (13, 21, 1, 130.00, 130.00),
(14, 30, 1, 360.00, 360.00), (14, 32, 1, 180.00, 180.00),
(15, 40, 1, 210.00, 210.00), (15, 41, 1, 95.00, 95.00),
(16, 16, 1, 175.00, 175.00), (16, 17, 1, 230.00, 230.00),
(17, 15, 1, 165.00, 165.00), (17, 13, 1, 75.00, 75.00),
(18, 34, 1, 295.00, 295.00), (18, 37, 1, 250.00, 250.00),
(19, 27, 1, 135.00, 135.00), (19, 42, 1, 115.00, 115.00),
(20, 31, 1, 330.00, 330.00), (20, 32, 1, 180.00, 180.00),
(21, 7, 1, 280.00, 280.00), (21, 9, 1, 110.00, 110.00),
(22, 39, 1, 155.00, 155.00), (22, 38, 1, 110.00, 110.00), (22, 2, 1, 40.00, 40.00),
(23, 10, 1, 260.00, 260.00), (23, 11, 1, 120.00, 120.00),
(24, 35, 1, 225.00, 225.00), (24, 36, 1, 65.00, 65.00), (24, 44, 1, 95.00, 95.00),
(25, 19, 1, 340.00, 340.00), (25, 20, 1, 220.00, 220.00),
(26, 26, 1, 95.00, 95.00), (26, 28, 1, 60.00, 60.00), (26, 14, 1, 65.00, 65.00),
(27, 30, 1, 360.00, 360.00),
(28, 16, 1, 175.00, 175.00), (28, 3, 1, 150.00, 150.00),
(29, 40, 1, 210.00, 210.00), (29, 41, 1, 95.00, 95.00),
(30, 34, 1, 295.00, 295.00), (30, 36, 1, 65.00, 65.00),
(31, 15, 1, 165.00, 165.00), (31, 14, 1, 65.00, 65.00),
(32, 23, 1, 245.00, 245.00), (32, 24, 1, 160.00, 160.00),
(33, 19, 1, 340.00, 340.00), (33, 9, 1, 110.00, 110.00),
(34, 27, 1, 135.00, 135.00), (34, 29, 1, 90.00, 90.00),
(35, 30, 1, 360.00, 360.00), (35, 32, 1, 180.00, 180.00),
(36, 35, 1, 225.00, 225.00), (36, 37, 1, 250.00, 250.00);

-- Payments for Orders 10-36
INSERT INTO PAYMENT (order_id, payment_method, payment_status, transaction_id, payment_date, amount) VALUES
(10, 'UPI', 'SUCCESS', 'TXN-20261115-0010', '2026-11-15 08:20:10', 255.00),
(11, 'CARD', 'SUCCESS', 'TXN-20261117-0011', '2026-11-17 19:45:10', 460.00),
(12, 'UPI', 'SUCCESS', 'TXN-20261119-0012', '2026-11-19 13:05:10', 440.00),
(13, 'WALLET', 'SUCCESS', 'TXN-20261121-0013', '2026-11-21 20:10:10', 510.00),
(14, 'UPI', 'SUCCESS', 'TXN-20261123-0014', '2026-11-23 12:40:10', 580.00),
(15, 'COD', 'SUCCESS', 'TXN-20261125-0015', '2026-11-25 13:52:00', 335.00),
(16, 'CARD', 'SUCCESS', 'TXN-20261127-0016', '2026-11-27 19:35:10', 440.00),
(17, 'UPI', 'SUCCESS', 'TXN-20261129-0017', '2026-11-29 08:50:10', 270.00),
(18, 'UPI', 'SUCCESS', 'TXN-20261201-0018', '2026-12-01 20:20:10', 585.00),
(19, 'UPI', 'SUCCESS', 'TXN-20261203-0019', '2026-12-03 09:10:10', 275.00),
(20, 'CARD', 'SUCCESS', 'TXN-20261204-0020', '2026-12-04 19:50:10', 545.00),
(21, 'UPI', 'SUCCESS', 'TXN-20261205-0021', '2026-12-05 13:00:10', 420.00),
(22, 'WALLET', 'SUCCESS', 'TXN-20261206-0022', '2026-12-06 12:45:10', 330.00),
(23, 'UPI', 'SUCCESS', 'TXN-20261207-0023', '2026-12-07 19:15:10', 415.00),
(24, 'CARD', 'SUCCESS', 'TXN-20261208-0024', '2026-12-08 20:30:10', 420.00),
(25, 'UPI', 'SUCCESS', 'TXN-20261209-0025', '2026-12-09 13:30:10', 595.00),
(26, 'UPI', 'SUCCESS', 'TXN-20261210-0026', '2026-12-10 08:40:10', 245.00),
(27, 'UPI', 'SUCCESS', 'TXN-20261210-0027', '2026-12-10 20:05:10', 395.00),
(28, 'WALLET', 'SUCCESS', 'TXN-20261211-0028', '2026-12-11 19:40:10', 360.00),
(29, 'CARD', 'FAILED', 'TXN-20261212-0029', '2026-12-12 13:10:10', 335.00),
(30, 'UPI', 'SUCCESS', 'TXN-20261213-0030', '2026-12-13 20:15:10', 395.00),
(31, 'UPI', 'SUCCESS', 'TXN-20261214-0031', '2026-12-14 08:55:10', 260.00),
(32, 'UPI', 'SUCCESS', 'TXN-20261214-0032', '2026-12-14 19:55:10', 440.00),
(33, 'CARD', 'SUCCESS', 'TXN-20261214-0033', '2026-12-14 20:05:10', 490.00),
(34, 'UPI', 'SUCCESS', 'TXN-20261214-0034', '2026-12-14 20:15:10', 250.00),
(35, 'COD', 'PENDING', 'TXN-20261214-0035', '2026-12-14 20:25:10', 580.00),
(36, 'UPI', 'SUCCESS', 'TXN-20261214-0036', '2026-12-14 20:32:10', 510.00);

-- Order Status History for Orders 10-36
INSERT INTO ORDER_STATUS_HISTORY (order_id, previous_status, current_status, updated_at) VALUES
(10, NULL, 'PLACED', '2026-11-15 08:20:00'), (10, 'PLACED', 'PREPARING', '2026-11-15 08:26:00'), (10, 'PREPARING', 'OUT_FOR_DELIVERY', '2026-11-15 08:42:00'), (10, 'OUT_FOR_DELIVERY', 'DELIVERED', '2026-11-15 08:56:00'),
(11, NULL, 'PLACED', '2026-11-17 19:45:00'), (11, 'PLACED', 'OUT_FOR_DELIVERY', '2026-11-17 20:10:00'), (11, 'OUT_FOR_DELIVERY', 'DELIVERED', '2026-11-17 20:27:00'),
(12, NULL, 'PLACED', '2026-11-19 13:05:00'), (12, 'PLACED', 'OUT_FOR_DELIVERY', '2026-11-19 13:30:00'), (12, 'OUT_FOR_DELIVERY', 'DELIVERED', '2026-11-19 13:47:00'),
(13, NULL, 'PLACED', '2026-11-21 20:10:00'), (13, 'PLACED', 'OUT_FOR_DELIVERY', '2026-11-21 20:34:00'), (13, 'OUT_FOR_DELIVERY', 'DELIVERED', '2026-11-21 20:52:00'),
(14, NULL, 'PLACED', '2026-11-23 12:40:00'), (14, 'PLACED', 'OUT_FOR_DELIVERY', '2026-11-23 13:05:00'), (14, 'OUT_FOR_DELIVERY', 'DELIVERED', '2026-11-23 13:21:00'),
(15, NULL, 'PLACED', '2026-11-25 13:15:00'), (15, 'PLACED', 'DELIVERED', '2026-11-25 13:52:00'),
(16, NULL, 'PLACED', '2026-11-27 19:35:00'), (16, 'PLACED', 'DELIVERED', '2026-11-27 20:16:00'),
(17, NULL, 'PLACED', '2026-11-29 08:50:00'), (17, 'PLACED', 'DELIVERED', '2026-11-29 09:24:00'),
(18, NULL, 'PLACED', '2026-12-01 20:20:00'), (18, 'PLACED', 'DELIVERED', '2026-12-01 21:02:00'),
(19, NULL, 'PLACED', '2026-12-03 09:10:00'), (19, 'PLACED', 'DELIVERED', '2026-12-03 09:44:00'),
(20, NULL, 'PLACED', '2026-12-04 19:50:00'), (20, 'PLACED', 'DELIVERED', '2026-12-04 20:31:00'),
(21, NULL, 'PLACED', '2026-12-05 13:00:00'), (21, 'PLACED', 'DELIVERED', '2026-12-05 13:41:00'),
(22, NULL, 'PLACED', '2026-12-06 12:45:00'), (22, 'PLACED', 'DELIVERED', '2026-12-06 13:22:00'),
(23, NULL, 'PLACED', '2026-12-07 19:15:00'), (23, 'PLACED', 'DELIVERED', '2026-12-07 19:57:00'),
(24, NULL, 'PLACED', '2026-12-08 20:30:00'), (24, 'PLACED', 'DELIVERED', '2026-12-08 21:11:00'),
(25, NULL, 'PLACED', '2026-12-09 13:30:00'), (25, 'PLACED', 'DELIVERED', '2026-12-09 14:12:00'),
(26, NULL, 'PLACED', '2026-12-10 08:40:00'), (26, 'PLACED', 'DELIVERED', '2026-12-10 09:14:00'),
(27, NULL, 'PLACED', '2026-12-10 20:05:00'), (27, 'PLACED', 'DELIVERED', '2026-12-10 20:46:00'),
(28, NULL, 'PLACED', '2026-12-11 19:40:00'), (28, 'PLACED', 'DELIVERED', '2026-12-11 20:20:00'),
(29, NULL, 'PLACED', '2026-12-12 13:10:00'), (29, 'PLACED', 'CANCELLED', '2026-12-12 13:13:00'),
(30, NULL, 'PLACED', '2026-12-13 20:15:00'), (30, 'PLACED', 'DELIVERED', '2026-12-13 20:54:00'),
(31, NULL, 'PLACED', '2026-12-14 08:55:00'), (31, 'PLACED', 'DELIVERED', '2026-12-14 09:31:00'),
(32, NULL, 'PLACED', '2026-12-14 19:55:00'), (32, 'PLACED', 'OUT_FOR_DELIVERY', '2026-12-14 20:22:00'),
(33, NULL, 'PLACED', '2026-12-14 20:05:00'), (33, 'PLACED', 'PICKED_UP', '2026-12-14 20:24:00'),
(34, NULL, 'PLACED', '2026-12-14 20:15:00'), (34, 'PLACED', 'READY_FOR_PICKUP', '2026-12-14 20:28:00'),
(35, NULL, 'PLACED', '2026-12-14 20:25:00'), (35, 'PLACED', 'CONFIRMED', '2026-12-14 20:28:00'),
(36, NULL, 'PLACED', '2026-12-14 20:32:00');

-- Delivery Tracking (IDs 16-39)
INSERT INTO DELIVERY_TRACKING (tracking_id, order_id, delivery_partner_id, current_location, latitude, longitude, tracking_status, last_updated) VALUES
(16, 10, 6, 'Luz Church Road, Mylapore', 13.033800, 80.268200, 'DELIVERED', '2026-11-15 08:56:00'),
(17, 11, 8, 'TTK Road, Alwarpet', 13.033500, 80.251200, 'DELIVERED', '2026-11-17 20:27:00'),
(18, 12, 10, 'Nungambakkam High Rd (290m off target)', 13.062800, 80.244200, 'DELIVERED', '2026-11-19 13:47:00'),
(19, 13, 6, 'Poonamallee High Rd, Kilpauk', 13.081200, 80.241400, 'DELIVERED', '2026-11-21 20:52:00'),
(20, 14, 8, 'East Coast Road, Thiruvanmiyur', 12.983000, 80.259400, 'DELIVERED', '2026-11-23 13:21:00'),
(21, 15, 10, 'OMR Perungudi Toll Plaza', 12.965400, 80.246100, 'DELIVERED', '2026-11-25 13:52:00'),
(22, 16, 1, 'Mount Poonamallee Rd, Porur', 13.038200, 80.156500, 'DELIVERED', '2026-11-27 20:16:00'),
(23, 17, 3, 'GST Road, Tambaram', 12.924900, 80.100000, 'DELIVERED', '2026-11-29 09:24:00'),
(24, 18, 6, 'Sholinganallur Junction (340m off target)', 12.904100, 80.231200, 'DELIVERED', '2026-12-01 21:02:00'),
(25, 19, 8, 'North Usman Rd, T. Nagar', 13.041800, 80.234100, 'DELIVERED', '2026-12-03 09:44:00'),
(26, 20, 10, 'Kalakshetra Rd, Thiruvanmiyur', 12.984500, 80.261000, 'DELIVERED', '2026-12-04 20:31:00'),
(27, 21, 1, 'Cenotaph Road, Alwarpet', 13.032900, 80.249800, 'DELIVERED', '2026-12-05 13:41:00'),
(28, 22, 3, 'Tidel Park Link Rd, Thoraipakkam', 12.939500, 80.236100, 'DELIVERED', '2026-12-06 13:22:00'),
(29, 23, 6, 'Harrington Road, Kilpauk', 13.076400, 80.239100, 'DELIVERED', '2026-12-07 19:57:00'),
(30, 24, 8, 'Lattice Bridge Rd, Adyar', 13.001200, 80.256500, 'DELIVERED', '2026-12-08 21:11:00'),
(31, 25, 10, '2nd Main Rd, Anna Nagar (260m off target)', 13.087500, 80.213400, 'DELIVERED', '2026-12-09 14:12:00'),
(32, 26, 1, 'TTK Road, Alwarpet', 13.033500, 80.251200, 'DELIVERED', '2026-12-10 09:14:00'),
(33, 27, 3, 'ECR Thiruvanmiyur', 12.983000, 80.259400, 'DELIVERED', '2026-12-10 20:46:00'),
(34, 28, 6, 'Porur Trunk Road', 13.038200, 80.156500, 'DELIVERED', '2026-12-11 20:20:00'),
(35, 30, 8, 'North Usman Rd, T. Nagar', 13.041800, 80.234100, 'DELIVERED', '2026-12-13 20:54:00'),
(36, 31, 10, 'Kalakshetra Rd, Thiruvanmiyur', 12.984500, 80.261000, 'DELIVERED', '2026-12-14 09:31:00'),
(37, 32, 7, 'Adyar Boat Club Rd (En route)', 13.021100, 80.252000, 'IN_TRANSIT', '2026-12-14 20:22:00'),
(38, 33, 9, 'Anna Nagar Roundtana', 13.084600, 80.218000, 'PICKED_UP', '2026-12-14 20:24:00'),
(39, 34, 4, 'Mylapore Tank Rd', 13.033800, 80.269700, 'ASSIGNED', '2026-12-14 20:28:00');

-- Delivery Verification (21 new rows -> total 27, with 4 total MISMATCHES: tracking 11, 18, 24, 31)
INSERT INTO DELIVERY_VERIFICATION (tracking_id, otp_code, proof_photo_url, delivered_lat, delivered_lng, address_match_status, verified_at) VALUES
(16, '8123', 'https://cdn.pulsebite.local/proof/ord-10.jpg', 13.033820, 80.268210, 'MATCHED', '2026-11-15 08:56:10'),
(17, '4591', 'https://cdn.pulsebite.local/proof/ord-11.jpg', 13.033510, 80.251230, 'MATCHED', '2026-11-17 20:27:10'),
(18, NULL, 'https://cdn.pulsebite.local/proof/ord-12-mismatch.jpg', 13.062800, 80.244200, 'MISMATCH', '2026-11-19 13:47:12'),
(19, '6204', 'https://cdn.pulsebite.local/proof/ord-13.jpg', 13.081210, 80.241410, 'MATCHED', '2026-11-21 20:52:10'),
(20, '7718', 'https://cdn.pulsebite.local/proof/ord-14.jpg', 12.983010, 80.259420, 'MATCHED', '2026-11-23 13:21:10'),
(21, '3392', 'https://cdn.pulsebite.local/proof/ord-15.jpg', 12.965410, 80.246120, 'MATCHED', '2026-11-25 13:52:10'),
(22, '5041', 'https://cdn.pulsebite.local/proof/ord-16.jpg', 13.038210, 80.156520, 'MATCHED', '2026-11-27 20:16:10'),
(23, '2817', 'https://cdn.pulsebite.local/proof/ord-17.jpg', 12.924910, 80.100020, 'MATCHED', '2026-11-29 09:24:10'),
(24, NULL, 'https://cdn.pulsebite.local/proof/ord-18-mismatch.jpg', 12.904100, 80.231200, 'MISMATCH', '2026-12-01 21:02:15'),
(25, '9912', 'https://cdn.pulsebite.local/proof/ord-19.jpg', 13.041820, 80.234110, 'MATCHED', '2026-12-03 09:44:10'),
(26, '1148', 'https://cdn.pulsebite.local/proof/ord-20.jpg', 12.984510, 80.261010, 'MATCHED', '2026-12-04 20:31:10'),
(27, '6730', 'https://cdn.pulsebite.local/proof/ord-21.jpg', 13.032910, 80.249820, 'MATCHED', '2026-12-05 13:41:10'),
(28, '5509', 'https://cdn.pulsebite.local/proof/ord-22.jpg', 12.939510, 80.236120, 'MATCHED', '2026-12-06 13:22:10'),
(29, '4029', 'https://cdn.pulsebite.local/proof/ord-23.jpg', 13.076410, 80.239120, 'MATCHED', '2026-12-07 19:57:10'),
(30, '8824', 'https://cdn.pulsebite.local/proof/ord-24.jpg', 13.001210, 80.256510, 'MATCHED', '2026-12-08 21:11:10'),
(31, '1044', 'https://cdn.pulsebite.local/proof/ord-25-mismatch.jpg', 13.087500, 80.213400, 'MISMATCH', '2026-12-09 14:12:12'),
(32, '7195', 'https://cdn.pulsebite.local/proof/ord-26.jpg', 13.033510, 80.251220, 'MATCHED', '2026-12-10 09:14:10'),
(33, '3908', 'https://cdn.pulsebite.local/proof/ord-27.jpg', 12.983010, 80.259410, 'MATCHED', '2026-12-10 20:46:10'),
(34, '6215', 'https://cdn.pulsebite.local/proof/ord-28.jpg', 13.038220, 80.156510, 'MATCHED', '2026-12-11 20:20:10'),
(35, '4471', 'https://cdn.pulsebite.local/proof/ord-30.jpg', 13.041810, 80.234120, 'MATCHED', '2026-12-13 20:54:10'),
(36, '9284', 'https://cdn.pulsebite.local/proof/ord-31.jpg', 12.984520, 80.261020, 'MATCHED', '2026-12-14 09:31:10');

-- Feedback for Orders 10-31
INSERT INTO FEEDBACK (order_id, rating, comments, delivery_rating, submitted_at) VALUES
(10, 5, 'Podi idli and adai aviyal were piping hot.', 5, '2026-11-15 09:20:00'),
(11, 5, 'Rich butter chicken and soft garlic naan.', 5, '2026-11-17 20:50:00'),
(12, 4, 'Pasta tasted good, but left at wrong gate without OTP.', 2, '2026-11-19 14:10:00'),
(13, 5, 'Authentic mutton biryani!', 5, '2026-11-21 21:15:00'),
(14, 4, 'Fresh seer fish fry.', 4, '2026-11-23 13:50:00'),
(15, 4, 'Quick lunch delivery.', 5, '2026-11-25 14:10:00'),
(16, 4, 'Nice Schezwan rice.', 4, '2026-11-27 20:40:00'),
(18, 4, 'Food good; drop was at neighbouring tower.', 1, '2026-12-01 21:20:00'),
(19, 5, 'Crisp onion rava dosa.', 5, '2026-12-03 10:05:00'),
(20, 5, 'Prawn roast was awesome.', 5, '2026-12-04 20:55:00'),
(23, 4, 'Good pizza.', 4, '2026-12-07 20:20:00'),
(25, 4, 'Biryani hot, slight address confusion.', 2, '2026-12-09 14:40:00'),
(27, 5, 'Always reliable seafood.', 5, '2026-12-10 21:10:00'),
(30, 5, 'Great dinner.', 5, '2026-12-13 21:20:00');

-- Additional Complaints
INSERT INTO COMPLAINT (order_id, issue_type, description, complaint_status, created_at, resolved_at) VALUES
(12, 'WRONG_ADDRESS', 'Drop recorded 290m away on Nungambakkam High Rd without OTP.', 'OPEN', '2026-11-19 13:58:00', NULL),
(18, 'WRONG_ADDRESS', 'Package dropped 340m off target at adjacent IT park gate.', 'IN_PROGRESS', '2026-12-01 21:15:00', NULL),
(25, 'WRONG_ADDRESS', 'Delivered 260m away on parallel Anna Nagar lane.', 'RESOLVED', '2026-12-09 14:30:00', '2026-12-09 16:00:00'),
(29, 'PAYMENT_ISSUE', 'Card authorization declined; order auto-cancelled.', 'RESOLVED', '2026-12-12 13:18:00', '2026-12-12 14:05:00');

-- Recalculate RESTAURANT.rating from FEEDBACK
UPDATE RESTAURANT r
SET r.rating = (
  SELECT ROUND(AVG(f.rating), 1)
  FROM FEEDBACK f
  JOIN ORDERS o ON f.order_id = o.order_id
  WHERE o.restaurant_id = r.restaurant_id
)
WHERE EXISTS (
  SELECT 1
  FROM FEEDBACK f
  JOIN ORDERS o ON f.order_id = o.order_id
  WHERE o.restaurant_id = r.restaurant_id
);
