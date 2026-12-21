# FieldTrack — Express.js Backend API, Security & Google Maps Integration Guide

This document defines the exact REST APIs, Socket.IO real-time events, database schemas, security standards, Google Cloud keys, and environment variables required to connect your **Express.js Backend** with this **Next.js Frontend**.

---

## 1. Roles & Authentication Policy (High Security)

- **Strictly 3 Roles:** `admin`, `manager`, `employee` (**NO Super Admin**).
- **NO Public Register Endpoint:** Do **NOT** create `/auth/register`. Users (Admin, Manager, Employee) are pre-created directly in the database (via seed script or Admin panel DB entry).
- **Pre-Registered Login:** Employees sign in using their database-registered `email` + `password` to receive a short-lived **JWT Access Token** (15 min) + **HttpOnly Refresh Token Cookie** (7 days).
- **3-Step OTP Forgot Password Flow (Frontend Already Built):**
  1. `POST /auth/forgot-password` — User enters `email` → Backend checks DB, generates cryptographically random 6-digit OTP, stores **hashed OTP** (5 min expiry, max 5 tries), sends OTP via email. Frontend stores `email` in Redux Store.
  2. `POST /auth/verify-otp` — Frontend sends `{ email, otp }` together → Backend validates hash, expiry, and attempt count → marks OTP used and returns a short-lived single-use `resetToken` (JWT or random hashed token, 10 min TTL).
  3. `POST /auth/reset-password` — Frontend sends `{ email, resetToken, newPassword, confirmPassword }` → Backend verifies `resetToken`, validates password strength, hashes with `bcrypt` (12 salt rounds), updates DB, revokes all old refresh tokens, and invalidates `resetToken` → Frontend redirects to `/login`.

---

## 2. Complete REST API Specification

Base URL example: `https://api.yourdomain.com/api/v1`  
All protected routes require header: `Authorization: Bearer <accessToken>`

### A. Authentication & Password Recovery

| Method | Endpoint | Access | Request Body | Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/login` | Public (Rate-limited) | `{ "email": "rose@fieldtrack.io", "password": "..." }` | `{ "success": true, "accessToken": "<jwt>", "user": { "id", "employeeId", "name", "email", "role", "designation", "department", "team", "phone" } }` + `Set-Cookie: refreshToken=...; HttpOnly; Secure; SameSite=Strict` |
| `POST` | `/auth/refresh` | Cookie (`refreshToken`) | *(none)* | `{ "success": true, "accessToken": "<new-jwt>" }` |
| `POST` | `/auth/logout` | Authenticated | *(none)* | Clears `refreshToken` cookie & revokes token in DB → `{ "success": true }` |
| `GET` | `/auth/me` | Authenticated | *(none)* | `{ "success": true, "user": { ... } }` |
| `POST` | `/auth/forgot-password` | Public (Rate-limited: 3 req / 15 min per IP & email) | `{ "email": "rose@fieldtrack.io" }` | `{ "success": true, "message": "6-digit verification OTP sent to your email." }` |
| `POST` | `/auth/verify-otp` | Public (Rate-limited: 5 attempts max) | `{ "email": "rose@fieldtrack.io", "otp": "123456" }` | `{ "success": true, "verified": true, "resetToken": "<short-lived-single-use-token>" }` |
| `POST` | `/auth/reset-password` | Public (Requires valid `resetToken`) | `{ "email": "rose@fieldtrack.io", "resetToken": "...", "newPassword": "...", "confirmPassword": "..." }` | `{ "success": true, "message": "Password updated successfully. Please sign in." }` |

---

### B. Dashboard Overview

| Method | Endpoint | Access | Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/dashboard/overview` | `admin`, `manager` *(manager scoped to their `team`)* | `{ "stats": { "totalEmployees", "activeEmployees", "onDutyEmployees", "presentCount", "absentCount" }, "weeklyAttendance": [{ "day", "present", "absent" }], "recentNotifications": [...] }` |

---

### C. Attendance Management

| Method | Endpoint | Access | Request Body / Query | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/attendance/check-in` | `employee` | `{ "lat": 23.7925, "lng": 90.4078, "accuracy": 9, "timestamp": "ISO" }` | `{ "success": true, "attendance": { "id", "date", "checkIn", "location", "status": "On Duty" } }` |
| `POST` | `/attendance/check-out` | `employee` | `{ "lat": 23.7841, "lng": 90.4120, "timestamp": "ISO" }` | `{ "success": true, "attendance": { "id", "checkIn", "checkOut", "totalHours", "status": "Completed" } }` |
| `GET` | `/attendance` | `admin`, `manager` | Query: `?search=&date=` | `{ "data": [{ "id", "employeeId", "employeeName", "team", "date", "checkIn", "checkOut", "totalHours", "location", "verified", "status" }] }` |
| `GET` | `/attendance/my` | `employee` | Query: `?limit=30` | `{ "data": [...] }` (authenticated employee's own attendance history) |

---

### D. Live GPS Tracking & Location History

| Method | Endpoint | Access | Request Body / Query | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/locations/ping` | `employee` (On Duty) | `{ "lat": 23.7925, "lng": 90.4078, "accuracy": 9, "timestamp": "ISO" }` | Saves GPS point, reverse-geocodes via backend Google Geocoding API (cached), broadcasts via Socket.IO → `{ "success": true }` |
| `POST` | `/locations/batch-sync` | `employee` | `{ "points": [{ "lat", "lng", "accuracy", "timestamp", "queuedAt" }] }` | Saves offline-queued GPS points in chronological order → `{ "success": true, "synced": 12 }` |
| `GET` | `/locations/live` | `admin`, `manager` | Query: `?search=` | `{ "data": [{ "id", "name", "designation", "team", "status", "attendanceStatus", "location": { "lat", "lng", "address", "updatedAt" } }] }` |
| `GET` | `/locations/history/:employeeId` | `admin`, `manager` | Query: `?date=2026-12-21` | `{ "date": "2026-12-21", "points": [{ "time": "08:56 AM", "lat", "lng", "label" }] }` |

---

### E. Field Visits

| Method | Endpoint | Access | Request Body / Query | Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/field-visits` | `admin`, `manager`, `employee` *(scoped by role)* | Query: `?status=` | `{ "data": [{ "id", "employeeId", "employeeName", "team", "clientName", "purpose", "address", "coords", "notes", "checkInTime", "checkOutTime", "status" }] }` |
| `POST` | `/field-visits` | `admin`, `manager`, `employee` | `{ "employeeName", "clientName", "purpose", "address", "coords": { "lat", "lng" }, "notes" }` | `{ "success": true, "visit": { ... } }` |
| `PATCH` | `/field-visits/:id/complete` | `admin`, `manager`, `employee` | `{}` | Marks visit `Completed` with `checkOutTime` → `{ "success": true, "visit": { ... } }` |

---

### F. Notifications & Settings

| Method | Endpoint | Access | Request Body | Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/notifications` | `admin`, `manager`, `employee` | *(none)* | Role-filtered notifications array |
| `PATCH` | `/notifications/:id/read` | Authenticated | `{}` | `{ "success": true }` |
| `PATCH` | `/notifications/read-all` | Authenticated | `{}` | `{ "success": true }` |
| `GET` | `/settings` | `admin` ONLY | *(none)* | `{ "companyName", "timezone", "workStartTime", "workEndTime", "gpsIntervalSeconds", "minAccuracyMeters", "geofenceRadiusMeters", "offlineQueueEnabled", "requireGpsForCheckIn", "notifyManagerOnLateCheckIn" }` |
| `PUT` | `/settings` | `admin` ONLY | Settings payload above | `{ "success": true, "settings": { ... } }` |

---

## 3. Socket.IO Real-Time Events Contract

Connect with JWT auth handshake:
```js
io(SOCKET_URL, { auth: { token: accessToken } })
```

- **Server Auth Middleware:** Verify `socket.handshake.auth.token` with `JWT_ACCESS_SECRET`. Reject unauthenticated sockets immediately.
- **Rooms:**
  - Admins join room: `role:admin`
  - Managers join room: `team:<manager.team>`
  - Employees join room: `user:<employee.id>`
- **Events:**
  - **Client → Server:** `employee:location_update` — `{ lat, lng, accuracy, timestamp }`
  - **Server → Admin & Team Manager:** `employee:location_broadcast` — `{ employeeId, lat, lng, address, status, updatedAt }`
  - **Server → Admin & Team Manager:** `notification:new` — `{ id, title, message, type, time, read }`

---

## 4. Database Schema Blueprint (MongoDB / PostgreSQL)

1. **`users`**: `_id`, `employeeId` (unique), `name`, `email` (unique, lowercase, indexed), `passwordHash` (bcrypt 12 rounds), `role` (`"admin" | "manager" | "employee"`), `designation`, `department`, `team`, `phone`, `status` (`"on_duty" | "active" | "absent"`), `isActive`, `refreshTokenHash`, `createdAt`, `updatedAt`.
2. **`password_otps`**: `_id`, `email` (indexed), `otpHash` (SHA-256 / bcrypt), `expiresAt` (TTL index: 5 minutes), `attempts` (max 5), `used` (boolean), `resetTokenHash`, `resetTokenExpiresAt` (10 minutes).
3. **`attendances`**: `_id`, `employeeId` (ref `users`), `date` (`YYYY-MM-DD`), `checkInAt`, `checkOutAt`, `totalMinutes`, `checkInCoords`, `locationAddress`, `gpsAccuracy`, `verified`, `status` (`"On Duty" | "Present" | "Late" | "Completed" | "Absent"`).
4. **`location_logs`**: `_id`, `employeeId` (ref `users`), `date` (`YYYY-MM-DD`), `lat`, `lng`, `accuracy`, `address`, `recordedAt` (indexed with `employeeId + date` for fast route history).
5. **`field_visits`**: `_id`, `employeeId`, `employeeName`, `team`, `clientName`, `purpose`, `address`, `coords`, `notes`, `checkInTime`, `checkOutTime`, `status` (`"In Progress" | "Completed"`).
6. **`notifications`**: `_id`, `title`, `message`, `type`, `roleScope` (`["admin", "manager"]`), `team`, `readBy` (`[userId]`), `createdAt`.
7. **`settings`**: Singleton document storing shift hours, GPS interval, accuracy threshold, geofence radius, offline sync toggle.

---

## 5. High-Security Requirements for Express.js Backend

1. **No Public Sign-Up:** Only pre-seeded or Admin-inserted DB accounts can log in.
2. **Password Hashing:** `bcrypt` with cost factor `12` (or `argon2id`). Never return `passwordHash` in any API response.
3. **OTP Security:**
   - Generate with `crypto.randomInt(100000, 999999)` (never `Math.random()`).
   - Store **hashed** OTP in DB — never plain text.
   - Expire in **5 minutes**, lock after **5 wrong attempts**, invalidate immediately after use.
   - Issue a single-use `resetToken` upon successful OTP verification so `/auth/reset-password` cannot be bypassed without OTP verification.
4. **Rate Limiting (`express-rate-limit`):**
   - `/auth/login`: max 10 requests per 15 min per IP.
   - `/auth/forgot-password`: max 3 requests per 15 min per IP/email.
   - `/auth/verify-otp`: max 5 requests per 15 min per IP/email.
5. **Transport & Header Hardening:** `helmet()`, strict `cors({ origin: process.env.FRONTEND_URL, credentials: true })`, HTTPS enforced in production, `HttpOnly; Secure; SameSite=Strict` cookies for refresh tokens.
6. **Input Validation & Injection Protection:** Validate every request body/query with `zod` or `joi`; sanitize MongoDB/SQL queries; enforce strict RBAC middleware (`requireRole("admin")`, `requireRole("admin", "manager")`).

---

## 6. Google Cloud & Google Maps API Keys Guide

To enable real Google Maps + automatic street address lookup from GPS coordinates:

1. Go to [Google Cloud Console](https://console.cloud.google.com/) → Create a project (e.g., `FieldTrack-Prod`) → Enable Billing (Google gives \$200/month free credit, plenty for small/medium teams).
2. Enable these **2 APIs** under **APIs & Services → Library**:
   - **Maps JavaScript API** → renders the live interactive Google Map in the browser.
   - **Geocoding API** → converts GPS `(lat, lng)` into human-readable addresses like `"Banani Road 11, Dhaka"` **on the Backend**.
3. Create **2 separate restricted API keys** under **APIs & Services → Credentials**:
   - **Key 1 — Backend Server Key (`GOOGLE_MAPS_SERVER_KEY`)** *(Keep 100% in Backend `.env`!)*:
     - Application restriction: **IP addresses** (your Express server IP).
     - API restriction: **Geocoding API** ONLY.
   - **Key 2 — Browser Map Key (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`)** *(Public browser SDK key)*:
     - Application restriction: **Websites (HTTP referrers)** → add ONLY `https://your-vercel-app.vercel.app/*` and `http://localhost:3000/*`.
     - API restriction: **Maps JavaScript API** ONLY.
     - *(Because it is HTTP-referrer locked and limited to Maps JS only, it cannot be stolen or used on other domains. Leaving it blank automatically uses our built-in interactive map.)*

---

## 7. Environment Variables Setup (Secrets Strictly on Backend)

### Backend `.env` (ALL sensitive keys stay here!)
```env
NODE_ENV=production
PORT=5000

# Frontend Origin (for strict CORS & Socket.IO)
FRONTEND_URL=https://your-frontend.vercel.app

# Database (MongoDB Atlas or PostgreSQL)
DATABASE_URL=mongodb+srv://<user>:<pass>@cluster.mongodb.net/fieldtrack

# High-Security JWT Secrets (generate 64-byte random hex strings)
JWT_ACCESS_SECRET=your_64_char_random_access_secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_64_char_random_refresh_secret
JWT_REFRESH_EXPIRES_IN=7d
JWT_RESET_SECRET=your_64_char_random_reset_secret
JWT_RESET_EXPIRES_IN=10m

# OTP & Email Service (Gmail App Password / Brevo / Resend / SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=no-reply@yourdomain.com
SMTP_PASS=your_app_specific_password
EMAIL_FROM="FieldTrack Security <no-reply@yourdomain.com>"

# Google Maps Server Key (for Backend Geocoding — NEVER expose to frontend)
GOOGLE_MAPS_SERVER_KEY=AIzaSy...server_key_restricted_to_geocoding
```

### Frontend `.env.local` (ONLY Public Non-Secret URLs)
```env
# Point to your deployed Express.js REST API
NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com/api/v1

# Point to your deployed Express.js Socket.IO server
NEXT_PUBLIC_SOCKET_URL=https://api.yourdomain.com

# Optional: HTTP-referrer-restricted Google Maps JS key (leave empty for built-in map)
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
```

---

## 8. Copy-Paste Prompt for Your Express.js Backend

You can copy and paste the prompt below directly to build the matching backend:

> Build a production-grade, high-security **Express.js + Socket.IO + MongoDB (Mongoose)** backend for the **FieldTrack Employee GPS Tracking & Attendance System** following these exact requirements:
>
> 1. **Roles:** Strictly 3 roles: `admin`, `manager`, `employee` (NO Super Admin).
> 2. **No Public Register Page/Route:** Do NOT create `/auth/register`. Provide a CLI seed script (`npm run seed`) to insert initial Admin, Manager, and Employee accounts directly into the database.
> 3. **High-Security Auth & 3-Step OTP Forgot Password:**
>    - `POST /api/v1/auth/login` (bcrypt 12 rounds, short-lived JWT `accessToken` + `HttpOnly; Secure; SameSite=Strict` `refreshToken` cookie)
>    - `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`
>    - `POST /api/v1/auth/forgot-password` (`{ email }` → crypto 6-digit OTP, store SHA-256 hash with 5-min TTL & max 5 attempts, email via Nodemailer/SMTP)
>    - `POST /api/v1/auth/verify-otp` (`{ email, otp }` → verify email + hashed OTP, mark used, return short-lived single-use `resetToken`)
>    - `POST /api/v1/auth/reset-password` (`{ email, resetToken, newPassword, confirmPassword }` → verify `resetToken`, enforce strong password via Zod, hash & update DB, revoke old refresh tokens)
> 4. **Core REST Endpoints:**
>    - `GET /api/v1/dashboard/overview` (role-scoped KPIs & weekly attendance stats)
>    - `POST /api/v1/attendance/check-in`, `POST /api/v1/attendance/check-out`, `GET /api/v1/attendance`, `GET /api/v1/attendance/my`
>    - `POST /api/v1/locations/ping`, `POST /api/v1/locations/batch-sync` (offline queue batch), `GET /api/v1/locations/live`, `GET /api/v1/locations/history/:employeeId`
>    - Reverse-geocode `(lat, lng)` to readable street addresses on the backend using `GOOGLE_MAPS_SERVER_KEY` (with coordinate caching so API quota stays low).
>    - `GET /api/v1/field-visits`, `POST /api/v1/field-visits`, `PATCH /api/v1/field-visits/:id/complete`
>    - `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`, `PATCH /api/v1/notifications/read-all`
>    - `GET /api/v1/settings`, `PUT /api/v1/settings` (`admin` only)
> 5. **Socket.IO Real-Time:** Authenticate socket handshake with JWT `auth.token`. Listen to `employee:location_update`, persist GPS point, and emit `employee:location_broadcast` only to `role:admin` and the employee's `team:<team>` manager room.
> 6. **Security Hardening:** `helmet`, strict `cors` with `credentials: true`, `express-rate-limit` on all auth/OTP routes, Zod validation middleware, RBAC role-guard middleware, clean MVC folder structure (`routes`, `controllers`, `services`, `models`, `middlewares`, `validators`), and all secrets strictly inside backend `.env`.
