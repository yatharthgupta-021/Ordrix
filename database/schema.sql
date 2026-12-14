-- FOOD_DELIVERY_DB Schema (MySQL 8.0, 3NF, InnoDB, utf8mb4)
DROP DATABASE IF EXISTS FOOD_DELIVERY_DB;
CREATE DATABASE FOOD_DELIVERY_DB
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE FOOD_DELIVERY_DB;

-- 1. CUSTOMER
CREATE TABLE CUSTOMER (
  customer_id INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(60) NOT NULL,
  last_name VARCHAR(60) NOT NULL,
  dob DATE NOT NULL,
  age INT NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  registration_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. CUSTOMER_PHONE (Multivalued)
CREATE TABLE CUSTOMER_PHONE (
  customer_id INT NOT NULL,
  phone_number VARCHAR(20) NOT NULL,
  PRIMARY KEY (customer_id, phone_number),
  CONSTRAINT fk_customer_phone_customer
    FOREIGN KEY (customer_id) REFERENCES CUSTOMER(customer_id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. ADDRESS
CREATE TABLE ADDRESS (
  address_id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  street VARCHAR(200) NOT NULL,
  city VARCHAR(100) NOT NULL,
  pincode VARCHAR(10) NOT NULL,
  address_type ENUM('HOME', 'WORK', 'OTHER') NOT NULL DEFAULT 'HOME',
  CONSTRAINT fk_address_customer
    FOREIGN KEY (customer_id) REFERENCES CUSTOMER(customer_id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. RESTAURANT
CREATE TABLE RESTAURANT (
  restaurant_id INT AUTO_INCREMENT PRIMARY KEY,
  restaurant_name VARCHAR(150) NOT NULL,
  location VARCHAR(150) NOT NULL,
  contact_number VARCHAR(20) NOT NULL UNIQUE,
  opening_time TIME NOT NULL,
  closing_time TIME NOT NULL,
  rating DECIMAL(3,1) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT chk_restaurant_rating
    CHECK (rating IS NULL OR (rating >= 1.0 AND rating <= 5.0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. RESTAURANT_CUISINE (Multivalued)
CREATE TABLE RESTAURANT_CUISINE (
  restaurant_id INT NOT NULL,
  cuisine_type VARCHAR(50) NOT NULL,
  PRIMARY KEY (restaurant_id, cuisine_type),
  CONSTRAINT fk_restaurant_cuisine_restaurant
    FOREIGN KEY (restaurant_id) REFERENCES RESTAURANT(restaurant_id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. FOOD_ITEM
CREATE TABLE FOOD_ITEM (
  item_id INT AUTO_INCREMENT PRIMARY KEY,
  restaurant_id INT NOT NULL,
  item_name VARCHAR(120) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  category VARCHAR(40) NOT NULL,
  is_veg BOOLEAN NOT NULL DEFAULT TRUE,
  availability_status ENUM('AVAILABLE', 'OUT_OF_STOCK', 'UNAVAILABLE') NOT NULL DEFAULT 'AVAILABLE',
  CONSTRAINT chk_food_item_price CHECK (price > 0),
  CONSTRAINT fk_food_item_restaurant
    FOREIGN KEY (restaurant_id) REFERENCES RESTAURANT(restaurant_id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. DELIVERY_PARTNER
CREATE TABLE DELIVERY_PARTNER (
  delivery_partner_id INT AUTO_INCREMENT PRIMARY KEY,
  partner_name VARCHAR(120) NOT NULL,
  phone_number VARCHAR(20) NOT NULL UNIQUE,
  vehicle_number VARCHAR(20) NOT NULL UNIQUE,
  availability_status ENUM('AVAILABLE', 'BUSY', 'OFFLINE') NOT NULL DEFAULT 'AVAILABLE'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. ORDERS
CREATE TABLE ORDERS (
  order_id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  restaurant_id INT NOT NULL,
  address_id INT NOT NULL,
  order_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  delivery_fee DECIMAL(10,2) NOT NULL DEFAULT 30.00,
  total_amount DECIMAL(10,2) NOT NULL,
  order_status ENUM(
    'PLACED',
    'CONFIRMED',
    'PREPARING',
    'READY_FOR_PICKUP',
    'PICKED_UP',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED'
  ) NOT NULL DEFAULT 'PLACED',
  estimated_delivery_time DATETIME NOT NULL,
  CONSTRAINT chk_orders_delivery_fee CHECK (delivery_fee >= 0),
  CONSTRAINT chk_orders_total_amount CHECK (total_amount >= 0),
  CONSTRAINT fk_orders_customer
    FOREIGN KEY (customer_id) REFERENCES CUSTOMER(customer_id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_orders_restaurant
    FOREIGN KEY (restaurant_id) REFERENCES RESTAURANT(restaurant_id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_orders_address
    FOREIGN KEY (address_id) REFERENCES ADDRESS(address_id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. ORDER_ITEMS
CREATE TABLE ORDER_ITEMS (
  order_item_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  item_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  CONSTRAINT chk_order_items_quantity CHECK (quantity > 0),
  CONSTRAINT chk_order_items_unit_price CHECK (unit_price > 0),
  CONSTRAINT chk_order_items_subtotal CHECK (subtotal >= 0),
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES ORDERS(order_id)
    ON DELETE CASCADE,
  CONSTRAINT fk_order_items_item
    FOREIGN KEY (item_id) REFERENCES FOOD_ITEM(item_id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. PAYMENT
CREATE TABLE PAYMENT (
  payment_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  payment_method ENUM('UPI', 'CARD', 'WALLET', 'COD') NOT NULL,
  payment_status ENUM('SUCCESS', 'PENDING', 'FAILED', 'REFUNDED') NOT NULL,
  transaction_id VARCHAR(50) NOT NULL UNIQUE,
  payment_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  amount DECIMAL(10,2) NOT NULL,
  CONSTRAINT chk_payment_amount CHECK (amount > 0),
  CONSTRAINT fk_payment_order
    FOREIGN KEY (order_id) REFERENCES ORDERS(order_id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. ORDER_STATUS_HISTORY
CREATE TABLE ORDER_STATUS_HISTORY (
  history_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  previous_status VARCHAR(30) NULL,
  current_status VARCHAR(30) NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_history_order
    FOREIGN KEY (order_id) REFERENCES ORDERS(order_id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. DELIVERY_TRACKING
CREATE TABLE DELIVERY_TRACKING (
  tracking_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  delivery_partner_id INT NOT NULL,
  current_location VARCHAR(200) NOT NULL,
  latitude DECIMAL(9,6) NOT NULL,
  longitude DECIMAL(9,6) NOT NULL,
  tracking_status ENUM('ASSIGNED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED') NOT NULL,
  last_updated DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tracking_order
    FOREIGN KEY (order_id) REFERENCES ORDERS(order_id)
    ON DELETE CASCADE,
  CONSTRAINT fk_tracking_partner
    FOREIGN KEY (delivery_partner_id) REFERENCES DELIVERY_PARTNER(delivery_partner_id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. DELIVERY_VERIFICATION
CREATE TABLE DELIVERY_VERIFICATION (
  verification_id INT AUTO_INCREMENT PRIMARY KEY,
  tracking_id INT NOT NULL UNIQUE,
  otp_code VARCHAR(10) NULL,
  proof_photo_url VARCHAR(255) NOT NULL,
  delivered_lat DECIMAL(9,6) NOT NULL,
  delivered_lng DECIMAL(9,6) NOT NULL,
  address_match_status ENUM('MATCHED', 'MISMATCH') NOT NULL,
  verified_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_verification_tracking
    FOREIGN KEY (tracking_id) REFERENCES DELIVERY_TRACKING(tracking_id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. FEEDBACK
CREATE TABLE FEEDBACK (
  feedback_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL UNIQUE,
  rating INT NOT NULL,
  comments TEXT,
  delivery_rating INT NOT NULL,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_feedback_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT chk_feedback_delivery_rating CHECK (delivery_rating BETWEEN 1 AND 5),
  CONSTRAINT fk_feedback_order
    FOREIGN KEY (order_id) REFERENCES ORDERS(order_id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. COMPLAINT
CREATE TABLE COMPLAINT (
  complaint_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  issue_type VARCHAR(40) NOT NULL,
  description TEXT NOT NULL,
  complaint_status ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED') NOT NULL DEFAULT 'OPEN',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME NULL,
  CONSTRAINT fk_complaint_order
    FOREIGN KEY (order_id) REFERENCES ORDERS(order_id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8 Secondary Performance Indexes
CREATE INDEX idx_orders_date_status ON ORDERS (order_date, order_status);
CREATE INDEX idx_orders_customer ON ORDERS (customer_id, order_date);
CREATE INDEX idx_orders_restaurant ON ORDERS (restaurant_id, order_status);
CREATE INDEX idx_payment_status_order ON PAYMENT (payment_status, order_id);
CREATE INDEX idx_tracking_order_updated ON DELIVERY_TRACKING (order_id, last_updated);
CREATE INDEX idx_verification_match ON DELIVERY_VERIFICATION (address_match_status);
CREATE INDEX idx_complaint_status_created ON COMPLAINT (complaint_status, created_at);
CREATE INDEX idx_history_order_updated ON ORDER_STATUS_HISTORY (order_id, updated_at);

-- 2 Database Views
CREATE OR REPLACE VIEW v_live_order_board AS
SELECT
  o.order_id,
  o.order_date,
  o.order_status,
  o.delivery_fee,
  o.total_amount,
  o.estimated_delivery_time,
  c.customer_id,
  CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
  r.restaurant_id,
  r.restaurant_name,
  r.location AS restaurant_location,
  a.address_id,
  a.street AS delivery_address,
  a.city,
  a.pincode,
  a.address_type,
  p.payment_method,
  p.payment_status,
  p.transaction_id,
  dt.tracking_id,
  dt.tracking_status,
  dt.current_location,
  dt.latitude,
  dt.longitude,
  dt.last_updated AS tracking_updated_at,
  dp.delivery_partner_id,
  dp.partner_name,
  dp.vehicle_number
FROM ORDERS o
JOIN CUSTOMER c ON o.customer_id = c.customer_id
JOIN RESTAURANT r ON o.restaurant_id = r.restaurant_id
JOIN ADDRESS a ON o.address_id = a.address_id
LEFT JOIN PAYMENT p ON p.payment_id = (
  SELECT MAX(p2.payment_id) FROM PAYMENT p2 WHERE p2.order_id = o.order_id
)
LEFT JOIN DELIVERY_TRACKING dt ON dt.tracking_id = (
  SELECT dt2.tracking_id
  FROM DELIVERY_TRACKING dt2
  WHERE dt2.order_id = o.order_id
  ORDER BY dt2.last_updated DESC, dt2.tracking_id DESC
  LIMIT 1
)
LEFT JOIN DELIVERY_PARTNER dp ON dt.delivery_partner_id = dp.delivery_partner_id;

CREATE OR REPLACE VIEW v_wrong_address_audit AS
SELECT
  dv.verification_id,
  dv.tracking_id,
  dv.otp_code,
  dv.proof_photo_url,
  dv.delivered_lat,
  dv.delivered_lng,
  dv.address_match_status,
  dv.verified_at,
  dt.order_id,
  dt.current_location AS drop_location,
  dp.delivery_partner_id,
  dp.partner_name,
  dp.phone_number AS partner_phone,
  dp.vehicle_number,
  o.order_date,
  o.total_amount,
  c.customer_id,
  CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
  a.street AS intended_address,
  a.city,
  a.pincode,
  cp.complaint_id,
  cp.issue_type,
  cp.complaint_status,
  f.feedback_id,
  f.rating AS food_rating,
  f.delivery_rating
FROM DELIVERY_VERIFICATION dv
JOIN DELIVERY_TRACKING dt ON dv.tracking_id = dt.tracking_id
JOIN DELIVERY_PARTNER dp ON dt.delivery_partner_id = dp.delivery_partner_id
JOIN ORDERS o ON dt.order_id = o.order_id
JOIN CUSTOMER c ON o.customer_id = c.customer_id
JOIN ADDRESS a ON o.address_id = a.address_id
LEFT JOIN COMPLAINT cp ON cp.complaint_id = (
  SELECT MAX(cp2.complaint_id) FROM COMPLAINT cp2 WHERE cp2.order_id = o.order_id
)
LEFT JOIN FEEDBACK f ON o.order_id = f.order_id
WHERE dv.address_match_status = 'MISMATCH';
