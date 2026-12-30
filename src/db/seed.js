require('dotenv').config();
const bcrypt = require('bcryptjs');
const { queryOne, run } = require('./client');
const { initSchema } = require('./schema');

const DEFAULT_CARS = [
  {
    name: 'BMW X5',
    category: 'SUV',
    fuel_type: 'Petrol',
    transmission: 'Automatic',
    seats: 5,
    price_per_day: 9500,
    image_url: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1000&q=85',
    description: 'Luxury midsize SUV with panoramic sunroof, adaptive suspension, spacious cabin, and smooth highway performance.',
    is_available: 1,
    is_featured: 1,
  },
  {
    name: 'Mercedes-Benz E-Class',
    category: 'Luxury',
    fuel_type: 'Petrol',
    transmission: 'Automatic',
    seats: 5,
    price_per_day: 11200,
    image_url: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1000&q=85',
    description: 'Executive sedan built for business travel and special occasions with plush rear seating and refined quietness.',
    is_available: 1,
    is_featured: 1,
  },
  {
    name: 'Tesla Model 3',
    category: 'Electric',
    fuel_type: 'Electric',
    transmission: 'Automatic',
    seats: 5,
    price_per_day: 7800,
    image_url: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1000&q=85',
    description: 'Zero-emission electric sedan offering instant torque, minimalist glass-roof interior, and long highway range.',
    is_available: 1,
    is_featured: 1,
  },
  {
    name: 'Toyota Fortuner',
    category: 'SUV',
    fuel_type: 'Diesel',
    transmission: 'Automatic',
    seats: 7,
    price_per_day: 5200,
    image_url: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1000&q=85',
    description: 'Dependable 7-seater SUV ideal for family road trips, hill drives, and long-distance highway comfort.',
    is_available: 1,
    is_featured: 1,
  },
  {
    name: 'Honda City Hybrid',
    category: 'Sedan',
    fuel_type: 'Hybrid',
    transmission: 'Automatic',
    seats: 5,
    price_per_day: 3200,
    image_url: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1000&q=85',
    description: 'Fuel-efficient self-charging hybrid sedan with generous legroom, smooth automatic drive, and modern safety tech.',
    is_available: 1,
    is_featured: 1,
  },
  {
    name: 'Volkswagen Polo GT',
    category: 'Hatchback',
    fuel_type: 'Petrol',
    transmission: 'Manual',
    seats: 5,
    price_per_day: 2100,
    image_url: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1000&q=85',
    description: 'Compact, easy-to-park hatchback with solid European handling and economical city mileage.',
    is_available: 1,
    is_featured: 1,
  },
  {
    name: 'Audi A4',
    category: 'Luxury',
    fuel_type: 'Petrol',
    transmission: 'Automatic',
    seats: 5,
    price_per_day: 8400,
    image_url: 'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1000&q=85',
    description: 'Sleek German sedan featuring digital cockpit, LED headlamps, and balanced everyday luxury.',
    is_available: 1,
    is_featured: 0,
  },
  {
    name: 'Hyundai Ioniq 5',
    category: 'Electric',
    fuel_type: 'Electric',
    transmission: 'Automatic',
    seats: 5,
    price_per_day: 6400,
    image_url: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1000&q=85',
    description: 'Modern electric crossover with ultra-fast charging, lounge-style interior, and advanced driver assistance.',
    is_available: 1,
    is_featured: 0,
  },
];

async function seedDatabase() {
  // 1. Seed default Admin account (credentials read from env vars; never exposed in frontend)
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@driveease.com').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';

  const existingAdmin = await queryOne('SELECT id FROM users WHERE email = ?', [adminEmail]);
  if (!existingAdmin) {
    const hash = await bcrypt.hash(adminPassword, 10);
    await run(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES (?, ?, ?, ?, 'admin')`,
      ['DriveEase Admin', adminEmail, '9876543210', hash]
    );
  }

  // 2. Seed sample cars only when the cars table is empty
  const existingCar = await queryOne('SELECT id FROM cars LIMIT 1');
  if (!existingCar) {
    for (const car of DEFAULT_CARS) {
      await run(
        `INSERT INTO cars (
          name, category, fuel_type, transmission, seats,
          price_per_day, image_url, description, is_available, is_featured
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          car.name,
          car.category,
          car.fuel_type,
          car.transmission,
          car.seats,
          car.price_per_day,
          car.image_url,
          car.description,
          car.is_available,
          car.is_featured,
        ]
      );
    }
  }
}

if (require.main === module) {
  (async () => {
    try {
      await initSchema();
      await seedDatabase();
      console.log('DriveEase database initialized and seeded.');
      process.exit(0);
    } catch (err) {
      console.error('Database seed failed:', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase };
