const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Shipping rule (frontend/js/cart.js ke saath same): Rs 15,000 se upar free, warna Rs 250
const FREE_SHIP_OVER = 15000;
const SHIPPING = 250;

function withItems(orders) {
  const stmt = db.prepare(
    `SELECT oi.product_id, oi.name, oi.price, oi.quantity, p.category AS cat
     FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ?`
  );
  return orders.map((o) => ({ ...o, items: stmt.all(o.id) }));
}

// Frontend ke item (id "p41" / naam) ko database ke asli product se match karta hai,
// taake price server se aaye (browser se bheji hui price par bharosa nahi) aur category save ho.
function resolveProduct(it) {
  const byId = Number.isInteger(Number(it.id)) && it.id !== '' && it.id !== null
    ? db.prepare('SELECT * FROM products WHERE id = ?').get(Number(it.id))
    : null;
  if (byId) return byId;
  if (it.name) return db.prepare('SELECT * FROM products WHERE LOWER(name) = LOWER(?)').get(String(it.name).trim()) || null;
  return null;
}

// POST /api/orders  { fullName, email, phone, address, city, paymentMethod, items }
router.post('/', requireAuth, (req, res) => {
  const { fullName, phone, address, city, paymentMethod, items = [] } = req.body || {};
  if (!fullName || !String(fullName).trim() || !address || !String(address).trim() || !city || !String(city).trim()) {
    return res.status(400).json({ error: 'Name, address aur city zaroori hain' });
  }

  const userId = req.user.id;
  if (!db.prepare('SELECT id FROM users WHERE id = ?').get(userId)) {
    return res.status(401).json({ error: 'Account nahi mila, dobara login karein' });
  }

  // Items body se, warna database cart se
  let orderList = Array.isArray(items) ? items : [];
  if (!orderList.length) {
    orderList = db.prepare(
      `SELECT p.id, p.name, p.price, c.quantity AS qty
       FROM cart_items c JOIN products p ON p.id = c.product_id WHERE c.user_id = ?`
    ).all(userId);
  }
  if (!orderList.length) return res.status(400).json({ error: 'Cart khali hai' });

  const lines = [];
  for (const it of orderList) {
    const qty = Math.min(Math.max(parseInt(it.qty ?? it.quantity) || 1, 1), 20);
    const product = resolveProduct(it);
    const price = product ? Number(product.price) : Number(it.price);
    if (!Number.isFinite(price) || price < 0) return res.status(400).json({ error: 'Product ki price sahi nahi hai' });
    lines.push({ product_id: product ? product.id : null, name: product ? product.name : String(it.name || 'Product'), price, qty });
  }

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const shipping = subtotal >= FREE_SHIP_OVER ? 0 : SHIPPING;
  const total = subtotal + shipping;

  const orderId = db.transaction(() => {
    const info = db.prepare(
      `INSERT INTO orders (user_id, total, full_name, phone, address, city, payment_method)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(userId, total, String(fullName).trim(), String(phone || '').trim(), String(address).trim(), String(city).trim(), String(paymentMethod || 'cod'));
    const insItem = db.prepare('INSERT INTO order_items (order_id, product_id, name, price, quantity) VALUES (?, ?, ?, ?, ?)');
    for (const l of lines) insItem.run(info.lastInsertRowid, l.product_id, l.name, l.price, l.qty);
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(userId);
    return info.lastInsertRowid;
  })();

  const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  res.status(201).json({ ...withItems([created])[0], subtotal, shipping });
});

// GET /api/orders - logged in user ke orders
router.get('/', requireAuth, (req, res) => {
  const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(req.user.id);
  res.json(withItems(orders));
});

// GET /api/orders/:id
router.get('/:id', requireAuth, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!order) return res.status(404).json({ error: 'Order nahi mila' });
  res.json(withItems([order])[0]);
});

module.exports = router;
