const express = require('express');
const { query, queryOne, run } = require('../db/client');
const { requireAuth } = require('../middleware/auth');
const { diffDays, todayUtcString } = require('../middleware/validate');

const router = express.Router();

// POST /api/bookings (create a booking with overlap prevention)
router.post('/', requireAuth, async (req, res) => {
  try {
    const carId = Number(req.body.car_id);
    const pickupDate = String(req.body.pickup_date || '').trim();
    const returnDate = String(req.body.return_date || '').trim();

    if (!Number.isInteger(carId) || carId <= 0) {
      return res.status(400).json({ error: 'Please select a valid car.' });
    }
    if (!pickupDate || !returnDate) {
      return res.status(400).json({ error: 'Pickup date and return date are required.' });
    }
    if (pickupDate < todayUtcString()) {
      return res.status(400).json({ error: 'Pickup date cannot be in the past.' });
    }

    const totalDays = diffDays(pickupDate, returnDate);
    if (totalDays === null || totalDays < 1) {
      return res.status(400).json({ error: 'Return date must be at least 1 day after pickup date.' });
    }

    const car = await queryOne('SELECT * FROM cars WHERE id = ?', [carId]);
    if (!car || !car.is_available) {
      return res.status(404).json({ error: 'This car is not available for booking.' });
    }

    // Prevent overlapping bookings for the same car
    const conflict = await queryOne(
      `SELECT id FROM bookings
       WHERE car_id = ?
         AND status IN ('Pending', 'Approved')
         AND pickup_date < ?
         AND return_date > ?`,
      [carId, returnDate, pickupDate]
    );

    if (conflict) {
      return res.status(409).json({
        error: 'This car is already booked for the selected dates. Please choose different dates.',
      });
    }

    const totalPrice = Math.round(Number(car.price_per_day) * totalDays);

    const result = await run(
      `INSERT INTO bookings (user_id, car_id, pickup_date, return_date, total_days, total_price, status)
       VALUES (?, ?, ?, ?, ?, ?, 'Pending')`,
      [req.user.id, carId, pickupDate, returnDate, totalDays, totalPrice]
    );

    const booking = await queryOne(
      `SELECT b.*, c.name AS car_name, c.category, c.image_url
       FROM bookings b
       JOIN cars c ON c.id = b.car_id
       WHERE b.id = ?`,
      [result.lastInsertRowid]
    );

    res.status(201).json({
      message: 'Booking request submitted successfully!',
      booking,
    });
  } catch (err) {
    console.error('Create booking error:', err);
    res.status(500).json({ error: 'Failed to create booking.' });
  }
});

// GET /api/bookings/my (customer booking history)
router.get('/my', requireAuth, async (req, res) => {
  try {
    const bookings = await query(
      `SELECT b.*, c.name AS car_name, c.category, c.image_url, c.price_per_day
       FROM bookings b
       JOIN cars c ON c.id = b.car_id
       WHERE b.user_id = ?
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    res.json({ bookings });
  } catch (err) {
    console.error('My bookings error:', err);
    res.status(500).json({ error: 'Failed to load your bookings.' });
  }
});

// PATCH /api/bookings/:id/cancel (cancel own booking)
router.patch('/:id/cancel', requireAuth, async (req, res) => {
  try {
    const bookingId = Number(req.params.id);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return res.status(400).json({ error: 'Invalid booking ID.' });
    }

    const booking = await queryOne('SELECT * FROM bookings WHERE id = ?', [bookingId]);

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    if (booking.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to cancel this booking.' });
    }
    if (booking.status !== 'Pending' && booking.status !== 'Approved') {
      return res.status(400).json({ error: `Cannot cancel a booking that is already ${booking.status.toLowerCase()}.` });
    }

    await run("UPDATE bookings SET status = 'Cancelled' WHERE id = ?", [bookingId]);
    res.json({ message: 'Booking cancelled successfully.' });
  } catch (err) {
    console.error('Cancel booking error:', err);
    res.status(500).json({ error: 'Failed to cancel booking.' });
  }
});

module.exports = router;
