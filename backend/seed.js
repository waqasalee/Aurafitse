// Admin account aur sample products banata hai (sirf tab jab pehle se na hon).
// Local par server khud chalata hai; haath se chalane ke liye: npm run seed
const bcrypt = require('bcryptjs');
const db = require('./db');

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@aurafit.com';
const isProd = process.env.NODE_ENV === 'production' || !!process.env.RENDER;

function seedIfEmpty() {
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';

  const adminRow = db.prepare('SELECT id, password_hash, role FROM users WHERE email = ?').get(ADMIN_EMAIL);
  if (!adminRow) {
    db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')")
      .run('Admin', ADMIN_EMAIL, bcrypt.hashSync(adminPassword, 10));
    console.log(`Admin ban gaya: ${ADMIN_EMAIL}` + (isProd ? '' : ` / ${adminPassword}`));
  } else if (!adminRow.password_hash || !bcrypt.compareSync(adminPassword, adminRow.password_hash) || adminRow.role !== 'admin') {
    // FIX: purane database mein admin ka password/role alag tha, isliye admin login nahi hota tha.
    // Har start par admin ko .env ke ADMIN_PASSWORD (default Admin@123) ke saath sync rakhte hain.
    db.prepare("UPDATE users SET password_hash = ?, role = 'admin' WHERE id = ?")
      .run(bcrypt.hashSync(adminPassword, 10), adminRow.id);
    console.log(`Admin ka password sync ho gaya: ${ADMIN_EMAIL}` + (isProd ? '' : ` / ${adminPassword}`));
  }

  if (db.prepare('SELECT COUNT(*) AS n FROM products').get().n < 10) {
    try {
      const importCatalog = require('./import-catalog');
      const count = importCatalog();
      console.log(`Catalog auto-imported: ${count} products.`);
    } catch (e) {
      console.warn('Catalog auto-import warning, using fallback samples:', e.message);
      const ins = db.prepare('INSERT INTO products (name, category, price, description, image, stock, gender) VALUES (?, ?, ?, ?, ?, ?, ?)');
      const samples = [
        ['Wireless Earbuds', 'electronics', 49.99, 'Bluetooth 5.3 earbuds', '', 50, 'unisex'],
        ['Running Shoes', 'shoes', 79.0, 'Lightweight running shoes', '', 30, 'unisex'],
        ['Gold Plated Necklace', 'jewelry', 35.5, 'Elegant necklace', '', 20, 'women'],
        ['Cotton T-Shirt', 'clothing', 19.99, 'Soft cotton tee', '', 100, 'unisex'],
        ['Table Lamp', 'home', 24.0, 'Minimal desk lamp', '', 40, 'unisex'],
      ];
      db.transaction(() => samples.forEach((s) => ins.run(...s)))();
      console.log(`${samples.length} sample products add ho gaye`);
    }
  }
}

module.exports = seedIfEmpty;
if (require.main === module) seedIfEmpty();
