const express = require('express');
const { query, queryOne } = require('../db/client');
const { todayUtcString } = require('../middleware/validate');

const router = express.Router();

// GET /api/cars/categories
router.get('/categories', async (_req, res) => {
  try {
    const rows = await query('SELECT DISTINCT category FROM cars ORDER BY category ASC');
    res.json({ categories: rows.map((r) => r.category) });
  } catch (err) {
    console.error('Get categories error:', err);
    res.status(500).json({ error: 'Failed to load categories.' });
  }
});

// GET /api/cars?search=...&category=...&featured=1
router.get('/', async (req, res) => {
  try {
    const { search, category, featured } = req.query;
    const conditions = ['is_available = 1'];
    const args = [];

    if (search && String(search).trim() !== '') {
      conditions.push('LOWER(name) LIKE ?');
      args.push(`%${String(search).trim().toLowerCase()}%`);
    }

    if (category && category !== 'all') {
      conditions.push('LOWER(category) = ?');
      args.push(String(category).trim().toLowerCase());
    }

    if (featured === '1' || featured === 'true') {
      conditions.push('is_featured = 1');
    }

    const cars = await query(
      `SELECT id, name, category, fuel_type, transmission, seats,
              price_per_day, image_url, description, is_available, is_featured
       FROM cars
       WHERE ${conditions.join(' AND ')}
       ORDER BY is_featured DESC, created_at DESC`,
      args
    );

    res.json({ cars });
  } catch (err) {
    console.error('Get cars error:', err);
    res.status(500).json({ error: 'Failed to load cars.' });
  }
});

// GET /api/cars/:id
router.get('/:id', async (req, res) => {
  try {
    const carId = Number(req.params.id);
    if (!Number.isInteger(carId) || carId <= 0) {
      return res.status(400).json({ error: 'Invalid car ID.' });
    }

    const car = await queryOne('SELECT * FROM cars WHERE id = ?', [carId]);
    if (!car) {
      return res.status(404).json({ error: 'Car not found.' });
    }

    const bookedRanges = await query(
      `SELECT pickup_date, return_date, status
       FROM bookings
       WHERE car_id = ? AND status IN ('Pending', 'Approved') AND return_date >= ?
       ORDER BY pickup_date ASC`,
      [carId, todayUtcString()]
    );

    res.json({ car, booked_ranges: bookedRanges });
  } catch (err) {
    console.error('Get car detail error:', err);
    res.status(500).json({ error: 'Failed to load car details.' });
  }
});

module.exports = router;
