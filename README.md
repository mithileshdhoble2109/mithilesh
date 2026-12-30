# DriveEase — Simple Car Rental Booking Web App

A clean, modern, and beginner-friendly **Car Rental Booking Web Application** built with **HTML, Tailwind CSS, Vanilla JavaScript, Node.js, Express.js**, and **SQLite (`@libsql/client`)** with **Turso** support for **Vercel** deployment.

---

## Features

- **Home Page**: Modern navigation bar, hero section with car search, featured cars, how it works, about, and contact sections.
- **User Authentication**: Registration (name, email, 10-digit phone, password), login, logout, **bcrypt** password hashing, and **JWT** sessions.
- **Car Listing**: View available cars with images, specs, daily price, search by name, and category filtering.
- **Car Details & Booking**: Pick pickup and return dates with automatic total cost calculation and double-booking prevention.
- **Booking Management**: View booking history, booking status (`Pending`, `Approved`, `Cancelled`, `Rejected`), and cancel bookings.
- **Admin Dashboard**: Separate admin login (`/admin-login`), view total cars/customers/bookings, view registered customers, add/edit/delete cars, and approve or reject booking requests.

---

## Database Schema (3 Tables)

1. **`users`**: `id`, `name`, `email`, `phone`, `password_hash`, `role` (`customer` / `admin`), `created_at`
2. **`cars`**: `id`, `name`, `category`, `fuel_type`, `transmission`, `seats`, `price_per_day`, `image_url`, `description`, `is_available`, `is_featured`, `created_at`
3. **`bookings`**: `id`, `user_id` (FK), `car_id` (FK), `pickup_date`, `return_date`, `total_days`, `total_price`, `status`, `created_at`

---

## Local Setup

> **Prerequisite**: Node.js `>= 18.0.0`

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create your environment file:
   ```bash
   cp .env.example .env
   ```
   Set a strong `JWT_SECRET` and your preferred `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Leave `TURSO_DATABASE_URL` blank to use a local SQLite database (`./data/driveease.db`).
3. Start the server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000`.
   - Customer Login / Register: `/login`
   - Admin Login: `/admin-login`
   - Admin Dashboard: `/admin`

---

## Deploying to Vercel with Turso

1. **Create a Turso database**:
   ```bash
   turso db create driveease
   turso db show driveease --url
   turso db tokens create driveease
   ```
2. **Import this repo into Vercel**. It automatically detects `vercel.json` and `api/index.js`.
3. **Add Environment Variables in Vercel**:
   - `TURSO_DATABASE_URL` — your `libsql://...` database URL
   - `TURSO_AUTH_TOKEN` — your Turso auth token
   - `JWT_SECRET` — a strong random string
   - `ADMIN_EMAIL` — your admin email
   - `ADMIN_PASSWORD` — your strong admin password
   - `NODE_ENV` — `production`
4. **Deploy.** Tables and initial data are created automatically on first API request.

---

## API Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new customer |
| `POST` | `/api/auth/login` | Customer login |
| `POST` | `/api/auth/admin-login` | Separate admin-only login |
| `POST` | `/api/auth/logout` | Clear session cookie |
| `GET` | `/api/auth/me` | Current logged-in user |
| `GET` | `/api/cars` | List/search/filter available cars |
| `GET` | `/api/cars/categories` | List distinct car categories |
| `GET` | `/api/cars/:id` | Car details & booked date ranges |
| `POST` | `/api/bookings` | Create booking (prevents overlaps) |
| `GET` | `/api/bookings/my` | Customer booking history |
| `PATCH` | `/api/bookings/:id/cancel` | Cancel own booking |
| `GET` | `/api/admin/stats` | Total cars, customers & bookings |
| `GET` | `/api/admin/customers` | List registered customers (Admin) |
| `GET/POST` | `/api/admin/cars` | List or add cars (Admin) |
| `PUT/DELETE` | `/api/admin/cars/:id` | Edit or delete car (Admin) |
| `GET` | `/api/admin/bookings` | List all customer bookings (Admin) |
| `PATCH` | `/api/admin/bookings/:id/status` | Approve or reject booking (Admin) |
