const express = require('express');
const { query, queryOne, run } = require('../db/client');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Protect all admin endpoints
router.use(requireAuth, requireAdmin);

const ALLOWED_FUELS = ['Petrol', 'Diesel', 'Electric', 'Hybrid'];
const ALLOWED_TRANSMISSIONS = ['Automatic', 'Manual'];

// GET /api/admin/stats (simple totals only)
router.get('/stats', async (_req, res) => {
  try {
    const totalCars = await queryOne('SELECT COUNT(*) AS count FROM cars');
    const totalCustomers = await queryOne("SELECT COUNT(*) AS count FROM users WHERE role = 'customer'");
    const totalBookings = await queryOne('SELECT COUNT(*) AS count FROM bookings');

    res.json({
      total_cars: Number(totalCars.count || 0),
      total_customers: Number(totalCustomers.count || 0),
      total_bookings: Number(totalBookings.count || 0),
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Failed to load dashboard stats.' });
  }
});

// GET /api/admin/customers
router.get('/customers', async (_req, res) => {
  try {
    const customers = await query(
      `SELECT u.id, u.name, u.email, u.phone, u.created_at,
              COUNT(b.id) AS total_bookings
       FROM users u
       LEFT JOIN bookings b ON b.user_id = u.id
       WHERE u.role = 'customer'
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );
    res.json({ customers });
  } catch (err) {
    console.error('Admin customers error:', err);
    res.status(500).json({ error: 'Failed to load customers.' });
  }
});

// GET /api/admin/cars
router.get('/cars', async (_req, res) => {
  try {
    const cars = await query('SELECT * FROM cars ORDER BY created_at DESC');
    res.json({ cars });
  } catch (err) {
    console.error('Admin cars error:', err);
    res.status(500).json({ error: 'Failed to load cars.' });
  }
});

// POST /api/admin/cars
router.post('/cars', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const category = String(req.body.category || '').trim();
    const fuelType = String(req.body.fuel_type || '').trim();
    const transmission = String(req.body.transmission || '').trim();
    const seats = Number(req.body.seats || 5);
    const pricePerDay = Number(req.body.price_per_day);
    const imageUrl = String(req.body.image_url || '').trim();
    const description = String(req.body.description || '').trim();
    const isAvailable = req.body.is_available === false ? 0 : 1;
    const isFeatured = req.body.is_featured ? 1 : 0;

    if (!name || !category || !imageUrl) {
      return res.status(400).json({ error: 'Name, category, and image URL are required.' });
    }
    if (!ALLOWED_FUELS.includes(fuelType)) {
      return res.status(400).json({ error: 'Invalid fuel type.' });
    }
    if (!ALLOWED_TRANSMISSIONS.includes(transmission)) {
      return res.status(400).json({ error: 'Invalid transmission type.' });
    }
    if (!Number.isFinite(pricePerDay) || pricePerDay <= 0) {
      return res.status(400).json({ error: 'Daily rental price must be greater than 0.' });
    }
    if (!Number.isInteger(seats) || seats < 2 || seats > 12) {
      return res.status(400).json({ error: 'Seats must be between 2 and 12.' });
    }

    const result = await run(
      `INSERT INTO cars (
        name, category, fuel_type, transmission, seats,
        price_per_day, image_url, description, is_available, is_featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, category, fuelType, transmission, seats, pricePerDay, imageUrl, description, isAvailable, isFeatured]
    );

    const car = await queryOne('SELECT * FROM cars WHERE id = ?', [result.lastInsertRowid]);
    res.status(201).json({ message: 'Car added successfully.', car });
  } catch (err) {
    console.error('Add car error:', err);
    res.status(500).json({ error: 'Failed to add car.' });
  }
});

// PUT /api/admin/cars/:id
router.put('/cars/:id', async (req, res) => {
  try {
    const carId = Number(req.params.id);
    if (!Number.isInteger(carId) || carId <= 0) {
      return res.status(400).json({ error: 'Invalid car ID.' });
    }

    const existing = await queryOne('SELECT * FROM cars WHERE id = ?', [carId]);
    if (!existing) {
      return res.status(404).json({ error: 'Car not found.' });
    }

    const name = String(req.body.name ?? existing.name).trim();
    const category = String(req.body.category ?? existing.category).trim();
    const fuelType = String(req.body.fuel_type ?? existing.fuel_type).trim();
    const transmission = String(req.body.transmission ?? existing.transmission).trim();
    const seats = Number(req.body.seats ?? existing.seats);
    const pricePerDay = Number(req.body.price_per_day ?? existing.price_per_day);
    const imageUrl = String(req.body.image_url ?? existing.image_url).trim();
    const description = String(req.body.description ?? existing.description).trim();
    const isAvailable = req.body.is_available !== undefined ? (req.body.is_available ? 1 : 0) : existing.is_available;
    const isFeatured = req.body.is_featured !== undefined ? (req.body.is_featured ? 1 : 0) : existing.is_featured;

    if (!name || !category || !imageUrl || !ALLOWED_FUELS.includes(fuelType) || !ALLOWED_TRANSMISSIONS.includes(transmission)) {
      return res.status(400).json({ error: 'Invalid car details provided.' });
    }
    if (!Number.isInteger(seats) || seats < 2 || seats > 12) {
      return res.status(400).json({ error: 'Seats must be between 2 and 12.' });
    }
    if (!Number.isFinite(pricePerDay) || pricePerDay <= 0) {
      return res.status(400).json({ error: 'Daily rental price must be greater than 0.' });
    }

    await run(
      `UPDATE cars
       SET name = ?, category = ?, fuel_type = ?, transmission = ?, seats = ?,
           price_per_day = ?, image_url = ?, description = ?, is_available = ?, is_featured = ?
       WHERE id = ?`,
      [name, category, fuelType, transmission, seats, pricePerDay, imageUrl, description, isAvailable, isFeatured, carId]
    );

    const car = await queryOne('SELECT * FROM cars WHERE id = ?', [carId]);
    res.json({ message: 'Car updated successfully.', car });
  } catch (err) {
    console.error('Update car error:', err);
    res.status(500).json({ error: 'Failed to update car.' });
  }
});

// DELETE /api/admin/cars/:id
router.delete('/cars/:id', async (req, res) => {
  try {
    const carId = Number(req.params.id);
    if (!Number.isInteger(carId) || carId <= 0) {
      return res.status(400).json({ error: 'Invalid car ID.' });
    }

    const result = await run('DELETE FROM cars WHERE id = ?', [carId]);
    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Car not found.' });
    }
    res.json({ message: 'Car deleted successfully.' });
  } catch (err) {
    console.error('Delete car error:', err);
    res.status(500).json({ error: 'Failed to delete car.' });
  }
});

// GET /api/admin/bookings
router.get('/bookings', async (_req, res) => {
  try {
    const bookings = await query(
      `SELECT b.*,
              u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
              c.name AS car_name, c.category
       FROM bookings b
       JOIN users u ON u.id = b.user_id
       JOIN cars c ON c.id = b.car_id
       ORDER BY b.created_at DESC`
    );
    res.json({ bookings });
  } catch (err) {
    console.error('Admin bookings error:', err);
    res.status(500).json({ error: 'Failed to load bookings.' });
  }
});

// PATCH /api/admin/bookings/:id/status (Approve or Reject)
router.patch('/bookings/:id/status', async (req, res) => {
  try {
    const bookingId = Number(req.params.id);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return res.status(400).json({ error: 'Invalid booking ID.' });
    }

    const status = String(req.body.status || '').trim();
    const allowed = ['Approved', 'Rejected', 'Cancelled'];

    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Status must be Approved, Rejected, or Cancelled.' });
    }

    const existing = await queryOne('SELECT status FROM bookings WHERE id = ?', [bookingId]);
    if (!existing) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    if (existing.status === 'Cancelled' && status !== 'Cancelled') {
      return res.status(400).json({ error: 'Cannot modify a booking cancelled by the customer.' });
    }

    await run('UPDATE bookings SET status = ? WHERE id = ?', [status, bookingId]);

    res.json({ message: `Booking marked as ${status}.`, status });
  } catch (err) {
    console.error('Update booking status error:', err);
    res.status(500).json({ error: 'Failed to update booking status.' });
  }
});

module.exports = router;
