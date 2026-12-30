const { getDb } = require('./client');

const SCHEMA_STATEMENTS = [
  `PRAGMA foreign_keys = ON`,

  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'admin')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,

  `CREATE TABLE IF NOT EXISTS cars (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    fuel_type TEXT NOT NULL CHECK(fuel_type IN ('Petrol', 'Diesel', 'Electric', 'Hybrid')),
    transmission TEXT NOT NULL CHECK(transmission IN ('Automatic', 'Manual')),
    seats INTEGER NOT NULL DEFAULT 5 CHECK(seats >= 2 AND seats <= 12),
    price_per_day REAL NOT NULL CHECK(price_per_day > 0),
    image_url TEXT NOT NULL,
    description TEXT DEFAULT '',
    is_available INTEGER NOT NULL DEFAULT 1,
    is_featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,

  `CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    car_id INTEGER NOT NULL,
    pickup_date TEXT NOT NULL,
    return_date TEXT NOT NULL,
    total_days INTEGER NOT NULL CHECK(total_days >= 1),
    total_price REAL NOT NULL CHECK(total_price >= 0),
    status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'Approved', 'Cancelled', 'Rejected')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (car_id) REFERENCES cars(id) ON DELETE CASCADE
  )`,

  `CREATE INDEX IF NOT EXISTS idx_cars_category ON cars(category)`,
  `CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_bookings_car ON bookings(car_id)`
];

async function initSchema() {
  const db = getDb();
  for (const sql of SCHEMA_STATEMENTS) {
    await db.execute(sql);
  }
}

module.exports = { initSchema };
