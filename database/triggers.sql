DROP TRIGGER IF EXISTS trg_orders_after_insert;
-- TRIGGER_SPLIT
CREATE TRIGGER trg_orders_after_insert
AFTER INSERT ON ORDERS
FOR EACH ROW
BEGIN
  INSERT INTO ORDER_STATUS_HISTORY (order_id, previous_status, current_status, updated_at)
  VALUES (NEW.order_id, NULL, NEW.order_status, NOW());
END;
-- TRIGGER_SPLIT
DROP TRIGGER IF EXISTS trg_orders_after_update;
-- TRIGGER_SPLIT
CREATE TRIGGER trg_orders_after_update
AFTER UPDATE ON ORDERS
FOR EACH ROW
BEGIN
  IF OLD.order_status <> NEW.order_status THEN
    INSERT INTO ORDER_STATUS_HISTORY (order_id, previous_status, current_status, updated_at)
    VALUES (NEW.order_id, OLD.order_status, NEW.order_status, NOW());
  END IF;

  IF NEW.order_status IN ('DELIVERED', 'CANCELLED') THEN
    UPDATE DELIVERY_PARTNER dp
    JOIN (
      SELECT delivery_partner_id
      FROM DELIVERY_TRACKING
      WHERE order_id = NEW.order_id
      ORDER BY last_updated DESC, tracking_id DESC
      LIMIT 1
    ) latest ON dp.delivery_partner_id = latest.delivery_partner_id
    SET dp.availability_status = 'AVAILABLE';
  END IF;
END;
-- TRIGGER_SPLIT
DROP TRIGGER IF EXISTS trg_feedback_after_insert;
-- TRIGGER_SPLIT
CREATE TRIGGER trg_feedback_after_insert
AFTER INSERT ON FEEDBACK
FOR EACH ROW
BEGIN
  DECLARE v_restaurant_id INT;
  SELECT restaurant_id INTO v_restaurant_id
  FROM ORDERS
  WHERE order_id = NEW.order_id;

  UPDATE RESTAURANT
  SET rating = (
    SELECT ROUND(AVG(f.rating), 1)
    FROM FEEDBACK f
    JOIN ORDERS o ON f.order_id = o.order_id
    WHERE o.restaurant_id = v_restaurant_id
  )
  WHERE restaurant_id = v_restaurant_id;
END;