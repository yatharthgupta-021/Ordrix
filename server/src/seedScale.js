const { CHENNAI_CENTROIDS, offsetCoords } = require('./utils/geo');

// Mulberry32 deterministic PRNG
function createPrng(seed = 20261214) {
  let state = seed >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatDate(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatDateTime(d) {
  return `${formatDate(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

function addMinutes(d, mins) {
  return new Date(d.getTime() + mins * 60000);
}

const FIRST_NAMES = [
  'Aarav', 'Aditi', 'Akash', 'Ananya', 'Arvind', 'Bhavna', 'Chaitanya', 'Deepika',
  'Devika', 'Dhruv', 'Divya', 'Gautam', 'Gayathri', 'Harish', 'Ishaan', 'Janani',
  'Karan', 'Karthik', 'Keerthana', 'Lakshmi', 'Madhav', 'Meera', 'Mukesh', 'Nandini',
  'Naveen', 'Neha', 'Nikhil', 'Nithya', 'Pallavi', 'Pooja', 'Pranav', 'Praveen',
  'Radhika', 'Rahul', 'Rajesh', 'Rakshitha', 'Rishabh', 'Ritu', 'Sandeep', 'Sanjana',
  'Saranya', 'Sathish', 'Shalini', 'Shreya', 'Siddharth', 'Smriti', 'Surya', 'Swathi',
  'Tanvi', 'Tarun', 'Uday', 'Vaishnavi', 'Varun', 'Vidya',
];

const LAST_NAMES = [
  'Subramanian', 'Venkatesh', 'Sundaram', 'Krishnamurthy', 'Natarajan', 'Balaji',
  'Raghavan', 'Ramaswamy', 'Srinivasan', 'Chandrasekhar', 'Parthasarathy', 'Menon',
  'Nair', 'Pillai', 'Rao', 'Sharma', 'Patel', 'Malhotra', 'Kapoor', 'Gopal',
  'Deshmukh', 'Joshi', 'Kulkarni', 'Bhat', 'Hegde', 'Iyengar', 'Chettiar', 'Mudaliar',
];

const STREET_NAMES = [
  '2nd Avenue', 'Cathedral Road', 'Luz Church Road', 'TTK Road', 'Khader Nawaz Khan Rd',
  'East Coast Road', 'OMR IT Corridor', 'Mount Poonamallee Rd', 'North Usman Road',
  'Kalakshetra Road', 'Harrington Road', 'Lattice Bridge Road', '1st Main Road',
  '3rd Cross Street', 'Bharathi Salai', 'Avvai Shanmugam Salai', 'Cenotaph Road',
  'GST Road', 'Velachery Main Road', 'Sardar Patel Road',
];

const EXTRA_RESTAURANTS = [
  { id: 6, name: 'Mylapore Filter House', idx: 9, phone: '4424641122', open: '06:30:00', close: '22:00:00', active: true, cuisines: ['South Indian', 'Breakfast', 'Beverages'] },
  { id: 7, name: 'Marina Coastal Grill', idx: 6, phone: '4424913344', open: '12:00:00', close: '23:30:00', active: true, cuisines: ['Seafood', 'Coastal', 'South Indian'] },
  { id: 8, name: 'Copper Chimney Express', idx: 11, phone: '4424325566', open: '11:30:00', close: '23:00:00', active: true, cuisines: ['North Indian', 'Mughlai', 'Tandoor'] },
  { id: 9, name: 'OMR Tiffin Co.', idx: 7, phone: '4424967788', open: '07:00:00', close: '22:30:00', active: true, cuisines: ['South Indian', 'Fast Food'] },
  { id: 10, name: 'Nungambakkam Noodle Bar', idx: 10, phone: '4428234411', open: '11:30:00', close: '23:30:00', active: true, cuisines: ['Chinese', 'Asian Fusion', 'Thai'] },
  { id: 11, name: 'Chettinad Spice Courtyard', idx: 12, phone: '4426448899', open: '11:00:00', close: '23:00:00', active: true, cuisines: ['Chettinad', 'South Indian'] },
  { id: 12, name: 'Thiruvanmiyur Bakehouse', idx: 13, phone: '4424512233', open: '08:30:00', close: '22:30:00', active: true, cuisines: ['Bakery', 'Desserts', 'Italian'] },
  { id: 13, name: 'Perungudi Kebab Factory', idx: 14, phone: '4424961144', open: '12:00:00', close: '23:45:00', active: true, cuisines: ['Mughlai', 'North Indian', 'Grill'] },
  { id: 14, name: 'Porur Curry Leaf', idx: 15, phone: '4424765500', open: '07:30:00', close: '22:30:00', active: true, cuisines: ['South Indian', 'North Indian'] },
  { id: 15, name: 'Tambaram Royal Biryani', idx: 16, phone: '4422263377', open: '11:00:00', close: '23:30:00', active: true, cuisines: ['Hyderabadi', 'Biryani'] },
  { id: 16, name: 'Sholinganallur Tech Cafe', idx: 17, phone: '4424508822', open: '08:00:00', close: '22:00:00', active: true, cuisines: ['Cafe', 'Fast Food', 'Beverages'] },
  { id: 17, name: 'T. Nagar Chaat & Sweets', idx: 8, phone: '4424349911', open: '10:00:00', close: '22:30:00', active: true, cuisines: ['Street Food', 'Desserts'] },
  { id: 18, name: 'Guindy Heritage Kitchen', idx: 2, phone: '4422507744', open: '09:00:00', close: '21:30:00', active: false, cuisines: ['Healthy Food', 'Continental'] },
];

const DISH_TEMPLATES = [
  ['Podi Idli', 'Steamed rice cakes tossed in spiced sesame podi', 95, 'BREAKFAST', true],
  ['Rava Masala Dosa', 'Crisp semolina dosa with spiced potato filling', 115, 'BREAKFAST', true],
  ['Medhu Vada', 'Golden lentil fritters with coconut chutney', 70, 'BREAKFAST', true],
  ['Chettinad Chicken Curry', 'Peppery roasted masala curry with curry leaves', 290, 'MAIN_COURSE', false],
  ['Paneer Butter Masala', 'Cottage cheese simmered in creamy tomato gravy', 245, 'MAIN_COURSE', true],
  ['Garlic Naan', 'Tandoor flatbread brushed with roasted garlic butter', 65, 'BREAD', true],
  ['Mutton Dum Biryani', 'Aged basmati slow-cooked with tender mutton', 345, 'MAIN_COURSE', false],
  ['Veg Pulao Bowl', 'Fragrant spiced basmati rice with garden vegetables', 185, 'MAIN_COURSE', true],
  ['Chicken 65', 'Crisp deep-fried spicy chicken bites', 225, 'STARTER', false],
  ['Gobi Manchurian', 'Crispy cauliflower florets in tangy garlic sauce', 165, 'STARTER', true],
  ['Butter Chicken', 'Char-grilled chicken in velvety makhani gravy', 295, 'MAIN_COURSE', false],
  ['Dal Tadka', 'Yellow lentils tempered with cumin and ghee', 175, 'MAIN_COURSE', true],
  ['Rose Milk Cooler', 'Chilled Madurai rose-infused sweet milk', 65, 'BEVERAGE', true],
  ['Gulab Jamun', 'Warm khoya dumplings soaked in saffron syrup', 95, 'DESSERT', true],
  ['Tawa Fish Fry', 'Coastal marinated seer fish seared on iron griddle', 360, 'MAIN_COURSE', false],
  ['Prawn Pepper Roast', 'Tiger prawns tossed with crushed Tellicherry pepper', 335, 'STARTER', false],
  ['Appam & Stew', 'Lacy rice hoppers with coconut vegetable stew', 170, 'MAIN_COURSE', true],
  ['Kothu Parotta', 'Minced flaky parotta stir-fried with spicy salna', 160, 'MAIN_COURSE', true],
  ['Chicken Kothu Parotta', 'Iron-griddle minced parotta with spiced chicken', 220, 'MAIN_COURSE', false],
  ['Schezwan Noodles', 'Spicy wok-tossed noodles with julienned veggies', 180, 'MAIN_COURSE', true],
  ['Crispy Corn Pepper', 'Sweet corn kernels tossed with cracked black pepper', 155, 'STARTER', true],
  ['Wood-Fired Pepperoni', 'Thin-crust pizza with spiced pepperoni and mozzarella', 350, 'MAIN_COURSE', false],
  ['Truffle Mushroom Pasta', 'Penne tossed in creamy herb mushroom sauce', 275, 'MAIN_COURSE', true],
  ['Chocolate Brownie', 'Warm dark chocolate walnut brownie', 140, 'DESSERT', true],
  ['Jigarthanda Classic', 'Madurai condensed milk and almond gum cooler', 110, 'BEVERAGE', true],
  ['Elaneer Payasam', 'Chilled tender coconut dessert', 125, 'DESSERT', true],
  ['Mini Tiffin Platter', 'Idli, pongal, vada, mini dosa and filter coffee', 175, 'COMBO', true],
  ['Curd Rice & Pickle', 'Tempered yogurt rice with pomegranate seeds', 110, 'MAIN_COURSE', true],
];

const RIDER_FIRST = [
  'Aravind', 'Balaji', 'Dinesh', 'Eswar', 'Gokul', 'Hariharan', 'Jagadeesh',
  'Kishore', 'Lokesh', 'Murali', 'Nagaraj', 'Prakash', 'Raghu', 'Senthil',
  'Thirumal', 'Udayakumar', 'Vignesh', 'Yogesh', 'Saravanan', 'Mahesh',
];

const RIDER_LAST = ['Kumar', 'Rajan', 'Moorthy', 'Nathan', 'Vel', 'Selvam', 'Babu', 'Prasad'];

async function batchInsert(conn, sqlPrefix, rows, chunkSize = 200) {
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    await conn.query(sqlPrefix, [chunk]);
  }
}

/**
 * Populates the scaled enterprise dataset (~3,700+ rows, 250 orders)
 * ON TOP of seed_compact.sql (IDs 1-9 preserved) BEFORE triggers.sql is applied.
 */
async function seedScaleData(conn) {
  const rand = createPrng(20261214);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const randInt = (min, max) => Math.floor(rand() * (max - min + 1)) + min;

  // 1. CUSTOMER (IDs 7..60 => 54 new, total 60)
  const customers = [];
  const usedEmails = new Set([
    'priya.raman@example.com',
    'arjun.mehta@example.com',
    'kavya.nair@example.com',
    'rohan.iyer@example.com',
    'sneha.k@example.com',
    'vikram.reddy@example.com',
  ]);
  const refDate = new Date('2026-12-14T00:00:00');
  for (let id = 7; id <= 60; id++) {
    const fn = FIRST_NAMES[(id - 7) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(id * 3) % LAST_NAMES.length];
    const year = randInt(1974, 2006);
    const month = randInt(1, 12);
    const day = randInt(1, 28);
    const dobStr = `${year}-${pad2(month)}-${pad2(day)}`;
    let age = refDate.getFullYear() - year;
    if (month > 12 || (month === 12 && day > 14)) age -= 1;

    let email = `${fn.toLowerCase()}.${ln.toLowerCase()}${id}@example.com`;
    while (usedEmails.has(email)) {
      email = `${fn.toLowerCase()}.${ln.toLowerCase()}.${id}@example.com`;
    }
    usedEmails.add(email);

    const regDaysAgo = randInt(19, 196);
    const regDate = new Date('2026-12-14T10:00:00');
    regDate.setDate(regDate.getDate() - regDaysAgo);
    regDate.setHours(randInt(8, 22), randInt(0, 59), randInt(0, 59));

    customers.push([
      id,
      fn,
      ln,
      dobStr,
      age,
      email,
      `$2b$10$scaleHashCustomer0000000000000000000000000000${pad2(id)}`,
      formatDateTime(regDate),
    ]);
  }
  await batchInsert(
    conn,
    'INSERT INTO CUSTOMER (customer_id, first_name, last_name, dob, age, email, password_hash, registration_date) VALUES ?',
    customers
  );

  // 2. CUSTOMER_PHONE (~96 new + 9 compact = ~105)
  const customerPhones = [];
  let phoneSeq = 9842000000;
  for (let cid = 7; cid <= 60; cid++) {
    customerPhones.push([cid, String(++phoneSeq)]);
    if (rand() < 0.75) {
      customerPhones.push([cid, String(++phoneSeq)]);
    }
    if (rand() < 0.15) {
      customerPhones.push([cid, String(++phoneSeq)]);
    }
  }
  await batchInsert(
    conn,
    'INSERT INTO CUSTOMER_PHONE (customer_id, phone_number) VALUES ?',
    customerPhones
  );

  // 3. ADDRESS (IDs 9..95 => 87 new, total 95)
  const addresses = [];
  const customerAddressesMap = new Map([
    [1, [{ id: 1, pincode: '600024' }, { id: 3, pincode: '600032' }]],
    [2, [{ id: 2, pincode: '600020' }]],
    [3, [{ id: 4, pincode: '600040' }]],
    [4, [{ id: 5, pincode: '600097' }, { id: 8, pincode: '600090' }]],
    [5, [{ id: 6, pincode: '600042' }]],
    [6, [{ id: 7, pincode: '600086' }]],
  ]);
  const addrTypes = ['HOME', 'WORK', 'OTHER'];
  // Guarantee at least 1 address for every customer 7..60 (54 addresses: IDs 9..62)
  let nextAddrId = 9;
  for (let cid = 7; cid <= 60; cid++) {
    const centroid = CHENNAI_CENTROIDS[(cid * 5) % CHENNAI_CENTROIDS.length];
    const street = `${randInt(2, 140)}, ${pick(STREET_NAMES)}, ${centroid.name}`;
    const addrId = nextAddrId++;
    addresses.push([addrId, cid, street, 'Chennai', centroid.pincode, 'HOME']);
    customerAddressesMap.set(cid, [{ id: addrId, pincode: centroid.pincode }]);
  }
  // Remaining addresses (IDs 63..95) distributed across customers 1..60
  while (nextAddrId <= 95) {
    const cid = randInt(1, 60);
    const centroid = pick(CHENNAI_CENTROIDS);
    const street = `${randInt(3, 180)}, ${pick(STREET_NAMES)}, ${centroid.name}`;
    const addrType = addrTypes[randInt(1, 2)];
    const addrId = nextAddrId++;
    addresses.push([addrId, cid, street, 'Chennai', centroid.pincode, addrType]);
    if (!customerAddressesMap.has(cid)) customerAddressesMap.set(cid, []);
    customerAddressesMap.get(cid).push({ id: addrId, pincode: centroid.pincode });
  }
  await batchInsert(
    conn,
    'INSERT INTO ADDRESS (address_id, customer_id, street, city, pincode, address_type) VALUES ?',
    addresses
  );

  // 4. RESTAURANT (IDs 6..18, total 18; 16 active, 2 inactive)
  const restaurantCentroidMap = new Map([
    [1, CHENNAI_CENTROIDS[0]],
    [2, CHENNAI_CENTROIDS[8]],
    [3, CHENNAI_CENTROIDS[3]],
    [4, CHENNAI_CENTROIDS[4]],
    [5, CHENNAI_CENTROIDS[10]],
  ]);
  const restaurants = [];
  const cuisines = [];
  for (const r of EXTRA_RESTAURANTS) {
    const centroid = CHENNAI_CENTROIDS[r.idx];
    restaurantCentroidMap.set(r.id, centroid);
    restaurants.push([
      r.id,
      r.name,
      `${centroid.name}, Chennai`,
      r.phone,
      r.open,
      r.close,
      r.active ? Number((3.8 + rand() * 1.1).toFixed(1)) : null,
      r.active ? 1 : 0,
    ]);
    for (const c of r.cuisines) {
      cuisines.push([r.id, c]);
    }
  }
  await batchInsert(
    conn,
    'INSERT INTO RESTAURANT (restaurant_id, restaurant_name, location, contact_number, opening_time, closing_time, rating, is_active) VALUES ?',
    restaurants
  );
  await batchInsert(
    conn,
    'INSERT INTO RESTAURANT_CUISINE (restaurant_id, cuisine_type) VALUES ?',
    cuisines
  );

  // 5. FOOD_ITEM (IDs 13..125, total 125)
  const foodItems = [];
  const restaurantItemsMap = new Map([
    [1, [{ id: 1, price: 90 }, { id: 2, price: 40 }, { id: 5, price: 85 }]],
    [2, [{ id: 3, price: 150 }, { id: 4, price: 190 }]],
    [3, [{ id: 7, price: 280 }, { id: 8, price: 240 }, { id: 9, price: 110 }]],
    [4, [{ id: 10, price: 260 }, { id: 11, price: 120 }]],
    [5, []],
  ]);

  let nextItemId = 13;
  // Give each restaurant 6..18 at least 6 items first (13*6 = 78 items -> IDs 13..90)
  for (let rid = 6; rid <= 18; rid++) {
    if (!restaurantItemsMap.has(rid)) restaurantItemsMap.set(rid, []);
    for (let k = 0; k < 6; k++) {
      const tpl = DISH_TEMPLATES[(rid * 5 + k * 3) % DISH_TEMPLATES.length];
      const itemId = nextItemId++;
      const priceJitter = randInt(-2, 4) * 5;
      const price = Math.max(40, Math.min(490, tpl[2] + priceJitter));
      const availRoll = rand();
      const avail = availRoll < 0.06 ? 'OUT_OF_STOCK' : availRoll < 0.10 ? 'UNAVAILABLE' : 'AVAILABLE';
      foodItems.push([itemId, rid, `${tpl[0]}`, tpl[1], price, tpl[3], tpl[4] ? 1 : 0, avail]);
      if (avail === 'AVAILABLE') {
        restaurantItemsMap.get(rid).push({ id: itemId, price });
      }
    }
  }
  // Fill IDs 91..125 across active restaurants 1..17
  while (nextItemId <= 125) {
    const rid = randInt(1, 17);
    if (rid === 5) continue; // keep restaurant 5 inactive
    const tpl = DISH_TEMPLATES[(nextItemId * 7) % DISH_TEMPLATES.length];
    const itemId = nextItemId++;
    const price = Math.max(40, Math.min(490, tpl[2] + randInt(-1, 6) * 5));
    const availRoll = rand();
    const avail = availRoll < 0.06 ? 'OUT_OF_STOCK' : availRoll < 0.10 ? 'UNAVAILABLE' : 'AVAILABLE';
    const suffix = ['Special', 'Classic', 'Chef Style', 'Combo'][nextItemId % 4];
    foodItems.push([itemId, rid, `${tpl[0]} (${suffix})`, tpl[1], price, tpl[3], tpl[4] ? 1 : 0, avail]);
    if (avail === 'AVAILABLE') {
      restaurantItemsMap.get(rid).push({ id: itemId, price });
    }
  }
  await batchInsert(
    conn,
    'INSERT INTO FOOD_ITEM (item_id, restaurant_id, item_name, description, price, category, is_veg, availability_status) VALUES ?',
    foodItems
  );

  // 6. DELIVERY_PARTNER (IDs 6..25, total 25)
  const partners = [];
  const activePartnerIds = [1, 2, 3, 4];
  const plateCodes = ['TN01', 'TN02', 'TN04', 'TN07', 'TN09', 'TN10', 'TN11', 'TN14', 'TN22'];
  for (let pid = 6; pid <= 25; pid++) {
    const name = `${RIDER_FIRST[(pid - 6) % RIDER_FIRST.length]} ${RIDER_LAST[(pid * 3) % RIDER_LAST.length]}`;
    const phone = `95001${String(pid).padStart(5, '0')}`;
    const plate = `${plateCodes[pid % plateCodes.length]}${String.fromCharCode(65 + (pid % 20))}${String.fromCharCode(66 + (pid % 18))}${1000 + pid * 137}`;
    const status = pid <= 15 ? 'AVAILABLE' : pid <= 22 ? 'BUSY' : 'OFFLINE';
    partners.push([pid, name, phone, plate, status]);
    if (status !== 'OFFLINE') activePartnerIds.push(pid);
  }
  await batchInsert(
    conn,
    'INSERT INTO DELIVERY_PARTNER (delivery_partner_id, partner_name, phone_number, vehicle_number, availability_status) VALUES ?',
    partners
  );

  // 7. ORDERS (IDs 10..250 => 241 generated, total 250)
  // Compact already has: 6 DELIVERED, 1 OUT_FOR_DELIVERY, 1 PREPARING, 1 CANCELLED.
  // Targets across 250 total: ~200 DELIVERED (194 new), ~16 active live orders dated 2026-12-14 (14 new + 2 compact), ~25 CANCELLED (24 new + 1 compact), remaining ~9 DELIVERED => 209 DELIVERED / 16 ACTIVE / 25 CANCELLED = 250!
  // Let's do exact: 199 new DELIVERED? Wait: 6 compact DELIVERED + 195 new DELIVERED = 201 DELIVERED; 24 new CANCELLED + 1 compact = 25 CANCELLED; 14 new active live orders + 2 compact active (Orders 2,9) = 16 active? Wait 201 + 25 + 16 = 242? Let's sum: 6 + 199 + 24 + 14? Wait 241 new orders:
  // 203 new DELIVERED + 24 new CANCELLED + 14 new ACTIVE = 241! (Total: 209 DELIVERED, 25 CANCELLED, 16 ACTIVE = 250).
  const activeStatuses = ['PLACED', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY'];
  const activeRestaurantIds = [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
  const deliveryFees = [25, 30, 35, 40, 45];

  const orders = [];
  const orderItems = [];
  const payments = [];
  const statusHistory = [];
  const trackings = [];
  const verifications = [];
  const feedbacks = [];
  const complaints = [];

  let nextTrackingId = 16; // compact ends at 15

  // Choose 17 orders among new DELIVERED orders (IDs 10..212) to be MISMATCH (total 18 with Order 5)
  const mismatchOrderIds = new Set();
  for (let m = 0; m < 17; m++) {
    mismatchOrderIds.add(12 + m * 11); // 12, 23, 34, ..., 188 (all within 10..212)
  }

  for (let oid = 10; oid <= 250; oid++) {
    let orderStatus;
    let orderDate;

    if (oid <= 212) {
      // 203 DELIVERED orders across 90 days (2026-09-15 to 2026-12-13)
      orderStatus = 'DELIVERED';
      const dayOffset = Math.floor(((oid - 10) / 203) * 89);
      orderDate = new Date('2026-09-15T00:00:00');
      orderDate.setDate(orderDate.getDate() + dayOffset);
      // Peak clustering: lunch (12-14) or dinner (19-22)
      const isDinner = rand() < 0.62;
      const hour = isDinner ? randInt(19, 21) : randInt(12, 14);
      orderDate.setHours(hour, randInt(0, 59), randInt(0, 59));
    } else if (oid <= 236) {
      // 24 CANCELLED orders spread across 90 days
      orderStatus = 'CANCELLED';
      const dayOffset = randInt(2, 88);
      orderDate = new Date('2026-09-15T00:00:00');
      orderDate.setDate(orderDate.getDate() + dayOffset);
      orderDate.setHours(randInt(11, 22), randInt(0, 59), randInt(0, 59));
    } else {
      // 14 ACTIVE live orders dated 2026-12-14
      orderStatus = activeStatuses[(oid - 237) % activeStatuses.length];
      orderDate = new Date('2026-12-14T19:30:00');
      orderDate = addMinutes(orderDate, (oid - 237) * 5);
    }

    const cid = randInt(1, 60);
    const custAddrs = customerAddressesMap.get(cid);
    const addr = pick(custAddrs);
    const rid = pick(activeRestaurantIds);
    const availableMenu = restaurantItemsMap.get(rid);

    // 2 to 4 distinct items from restaurant
    const numItems = Math.min(availableMenu.length, randInt(2, 4));
    const chosenIndices = new Set();
    while (chosenIndices.size < numItems) {
      chosenIndices.add(randInt(0, availableMenu.length - 1));
    }

    let itemsSubtotal = 0;
    for (const idx of chosenIndices) {
      const item = availableMenu[idx];
      const qty = randInt(1, 3);
      const sub = Number((qty * item.price).toFixed(2));
      itemsSubtotal += sub;
      orderItems.push([oid, item.id, qty, item.price, sub]);
    }

    const fee = pick(deliveryFees);
    const totalAmount = Number((itemsSubtotal + fee).toFixed(2));
    const estTime = addMinutes(orderDate, randInt(35, 50));

    orders.push([
      oid,
      cid,
      rid,
      addr.id,
      formatDateTime(orderDate),
      fee,
      totalAmount,
      orderStatus,
      formatDateTime(estTime),
    ]);

    // Payment
    const pmRoll = rand();
    const payMethod = pmRoll < 0.55 ? 'UPI' : pmRoll < 0.80 ? 'CARD' : pmRoll < 0.90 ? 'WALLET' : 'COD';
    let payStatus = 'SUCCESS';
    if (orderStatus === 'CANCELLED') {
      payStatus = rand() < 0.72 ? 'FAILED' : 'REFUNDED';
    } else if (payMethod === 'COD' && orderStatus !== 'DELIVERED') {
      payStatus = 'PENDING';
    }
    const payDate = addMinutes(orderDate, 1);
    const txnId = `TXN-${formatDate(orderDate).replace(/-/g, '')}-${String(oid).padStart(4, '0')}`;
    payments.push([oid, payMethod, payStatus, txnId, formatDateTime(payDate), totalAmount]);

    // Order Status History (monotonic timestamps)
    let cursor = new Date(orderDate.getTime());
    statusHistory.push([oid, null, 'PLACED', formatDateTime(cursor)]);

    if (orderStatus === 'CANCELLED') {
      cursor = addMinutes(cursor, randInt(2, 8));
      statusHistory.push([oid, 'PLACED', 'CANCELLED', formatDateTime(cursor)]);
      if (payStatus === 'FAILED') {
        complaints.push([
          oid,
          'PAYMENT_ISSUE',
          `Gateway authorization failed (${payMethod}); order auto-cancelled.`,
          rand() < 0.65 ? 'RESOLVED' : 'IN_PROGRESS',
          formatDateTime(addMinutes(cursor, 5)),
          rand() < 0.65 ? formatDateTime(addMinutes(cursor, 45)) : null,
        ]);
      }
      continue;
    }

    const flowSteps = [
      'PLACED',
      'CONFIRMED',
      'PREPARING',
      'READY_FOR_PICKUP',
      'PICKED_UP',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
    ];
    const targetIdx = flowSteps.indexOf(orderStatus);
    for (let s = 1; s <= targetIdx; s++) {
      const stepDelta = s === 3 ? randInt(8, 16) : s === 6 ? randInt(10, 22) : randInt(2, 7);
      cursor = addMinutes(cursor, stepDelta);
      statusHistory.push([oid, flowSteps[s - 1], flowSteps[s], formatDateTime(cursor)]);
    }

    // Delivery Tracking for orders that reached READY_FOR_PICKUP or beyond (or DELIVERED)
    if (targetIdx >= 3) {
      const restC = restaurantCentroidMap.get(rid) || CHENNAI_CENTROIDS[0];
      const destC = CHENNAI_CENTROIDS.find((c) => c.pincode === addr.pincode) || CHENNAI_CENTROIDS[1];
      const partnerId = pick(activePartnerIds);

      const assignTime = addMinutes(orderDate, randInt(14, 22));
      trackings.push([
        nextTrackingId++,
        oid,
        partnerId,
        `${restC.name} Dispatch Hub, Chennai`,
        restC.lat,
        restC.lng,
        'ASSIGNED',
        formatDateTime(assignTime),
      ]);

      if (targetIdx >= 4) {
        const midLat = Number(((restC.lat + destC.lat) / 2).toFixed(6));
        const midLng = Number(((restC.lng + destC.lng) / 2).toFixed(6));
        trackings.push([
          nextTrackingId++,
          oid,
          partnerId,
          `En route via ${restC.name}–${destC.name} Corridor`,
          midLat,
          midLng,
          'PICKED_UP',
          formatDateTime(addMinutes(assignTime, 6)),
        ]);
      }

      if (targetIdx >= 5) {
        const lat75 = Number((restC.lat * 0.25 + destC.lat * 0.75).toFixed(6));
        const lng75 = Number((restC.lng * 0.25 + destC.lng * 0.75).toFixed(6));
        trackings.push([
          nextTrackingId++,
          oid,
          partnerId,
          `Approaching ${destC.name} (${destC.pincode})`,
          lat75,
          lng75,
          'IN_TRANSIT',
          formatDateTime(addMinutes(assignTime, 15)),
        ]);
      }

      if (orderStatus === 'DELIVERED') {
        const isMismatch = mismatchOrderIds.has(oid);
        const driftMeters = isMismatch ? randInt(180, 650) : randInt(5, 45);
        const drop = offsetCoords(destC.lat, destC.lng, driftMeters, rand() * Math.PI * 2);
        const deliveredTrackingId = nextTrackingId++;
        const dropLabel = isMismatch
          ? `${destC.name} Side Lane (${driftMeters}m off target)`
          : `${destC.name}, Chennai (${destC.pincode})`;

        trackings.push([
          deliveredTrackingId,
          oid,
          partnerId,
          dropLabel,
          drop.lat,
          drop.lng,
          'DELIVERED',
          formatDateTime(cursor),
        ]);

        const otpCode = isMismatch && rand() < 0.55 ? null : String(randInt(1000, 9999));
        verifications.push([
          deliveredTrackingId,
          otpCode,
          `https://cdn.pulsebite.local/proof/ord-${oid}${isMismatch ? '-mismatch' : ''}.jpg`,
          drop.lat,
          drop.lng,
          isMismatch ? 'MISMATCH' : 'MATCHED',
          formatDateTime(addMinutes(cursor, 1)),
        ]);

        // Feedback (~80% of delivered orders, always on mismatches)
        if (isMismatch || rand() < 0.80) {
          const foodRating = isMismatch ? randInt(3, 5) : randInt(4, 5);
          const delivRating = isMismatch ? randInt(1, 2) : randInt(4, 5);
          const comment = isMismatch
            ? `Food was warm, but package was dropped ${driftMeters}m away from pin${otpCode ? '' : ' without OTP'}.`
            : pick([
                'Fresh, hot, and delivered right inside the promised window.',
                'Great packaging and polite delivery partner.',
                'Authentic flavours and crisp OTP handoff.',
                'Quick doorstep delivery in Chennai traffic.',
              ]);
          feedbacks.push([
            oid,
            foodRating,
            comment,
            delivRating,
            formatDateTime(addMinutes(cursor, randInt(10, 40))),
          ]);
        }

        // Complaint on mismatches & occasional late delivery
        if (isMismatch) {
          const cStatus = oid % 3 === 0 ? 'OPEN' : oid % 3 === 1 ? 'IN_PROGRESS' : 'RESOLVED';
          complaints.push([
            oid,
            'WRONG_ADDRESS',
            `Geo-fence alert: delivered ${driftMeters}m away from intended ${destC.name} pin.`,
            cStatus,
            formatDateTime(addMinutes(cursor, 8)),
            cStatus === 'RESOLVED' ? formatDateTime(addMinutes(cursor, 90)) : null,
          ]);
        } else if (rand() < 0.04) {
          const cStatus = rand() < 0.7 ? 'RESOLVED' : 'OPEN';
          complaints.push([
            oid,
            'LATE_DELIVERY',
            'Order arrived 14 minutes past estimated SLA during peak rush.',
            cStatus,
            formatDateTime(addMinutes(cursor, 12)),
            cStatus === 'RESOLVED' ? formatDateTime(addMinutes(cursor, 75)) : null,
          ]);
        }
      }
    }
  }

  // Execute batch inserts inside transaction
  await conn.beginTransaction();
  try {
    await batchInsert(
      conn,
      'INSERT INTO ORDERS (order_id, customer_id, restaurant_id, address_id, order_date, delivery_fee, total_amount, order_status, estimated_delivery_time) VALUES ?',
      orders
    );
    await batchInsert(
      conn,
      'INSERT INTO ORDER_ITEMS (order_id, item_id, quantity, unit_price, subtotal) VALUES ?',
      orderItems
    );
    await batchInsert(
      conn,
      'INSERT INTO PAYMENT (order_id, payment_method, payment_status, transaction_id, payment_date, amount) VALUES ?',
      payments
    );
    await batchInsert(
      conn,
      'INSERT INTO ORDER_STATUS_HISTORY (order_id, previous_status, current_status, updated_at) VALUES ?',
      statusHistory
    );
    await batchInsert(
      conn,
      'INSERT INTO DELIVERY_TRACKING (tracking_id, order_id, delivery_partner_id, current_location, latitude, longitude, tracking_status, last_updated) VALUES ?',
      trackings
    );
    await batchInsert(
      conn,
      'INSERT INTO DELIVERY_VERIFICATION (tracking_id, otp_code, proof_photo_url, delivered_lat, delivered_lng, address_match_status, verified_at) VALUES ?',
      verifications
    );
    await batchInsert(
      conn,
      'INSERT INTO FEEDBACK (order_id, rating, comments, delivery_rating, submitted_at) VALUES ?',
      feedbacks
    );
    if (complaints.length > 0) {
      await batchInsert(
        conn,
        'INSERT INTO COMPLAINT (order_id, issue_type, description, complaint_status, created_at, resolved_at) VALUES ?',
        complaints
      );
    }

    // Recalculate RESTAURANT.rating strictly from FEEDBACK
    await conn.query(`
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
      )
    `);

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  }
}

module.exports = {
  seedScaleData,
};
