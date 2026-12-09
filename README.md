# Campus Connect

Campus Connect is a full-stack student campus portal where students can browse campus notices, register for events with real-time seat tracking, submit and track complaints, access academic resources, read announcements, view notifications, and manage their profile. Administrators have access to an Admin Control Panel to manage notices, events, announcements, resources, and resolve student complaints.

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend:** Node.js, Express 5
- **Database:** MongoDB with Mongoose
- **Authentication & Security:** JWT (`jsonwebtoken`), `bcryptjs`, `express-rate-limit`, strict input validation

## Folder Structure

```text
campus connect/
├── index.html
├── style.css
├── api.js
├── script.js
├── README.md
├── .gitignore
└── backend/
    ├── package.json
    ├── .env.example
    ├── server.js
    ├── config/
    │   └── db.js
    ├── controllers/
    │   ├── announcementController.js
    │   ├── authController.js
    │   ├── complaintController.js
    │   ├── eventController.js
    │   ├── noticeController.js
    │   ├── notificationController.js
    │   ├── profileController.js
    │   └── resourceController.js
    ├── middleware/
    │   ├── authMiddleware.js
    │   ├── errorMiddleware.js
    │   └── validateMiddleware.js
    ├── models/
    │   ├── Announcement.js
    │   ├── Complaint.js
    │   ├── Event.js
    │   ├── EventRegistration.js
    │   ├── Notice.js
    │   ├── Notification.js
    │   ├── Resource.js
    │   └── User.js
    ├── routes/
    │   ├── announcementRoutes.js
    │   ├── authRoutes.js
    │   ├── complaintRoutes.js
    │   ├── eventRoutes.js
    │   ├── noticeRoutes.js
    │   ├── notificationRoutes.js
    │   ├── profileRoutes.js
    │   ├── resourceRoutes.js
    │   └── userRoutes.js
    └── seed/
        └── seed.js
```

## Prerequisites

- **Node.js** (v18 or later recommended) and **npm**
- **MongoDB** (a local MongoDB instance on `mongodb://127.0.0.1:27017/campus_connect` or a MongoDB Atlas connection string)

## Setup & Run

1. Navigate to the backend directory and install dependencies:
   ```bash
   cd backend
   npm install
   ```

2. Create a `.env` file from `.env.example` and configure your environment variables:
   ```bash
   cp .env.example .env
   ```
   Update `backend/.env` with:
   - `PORT=5000`
   - `MONGO_URI=mongodb://127.0.0.1:27017/campus_connect` (or your MongoDB Atlas `mongodb+srv://...` URI)
   - `JWT_SECRET=<your-strong-random-secret>`

3. Seed the database with initial notices, events, resources, announcements, notifications, and demo accounts:
   ```bash
   npm run seed
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Open `http://localhost:5000` in your browser.

## Demo Accounts

- **Student:** `student@campus.edu` / `123456`
- **Admin:** `admin@campus.edu` / `admin123`

## API Endpoints

All API routes are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>`.

### Authentication (`/api/auth` & `/api/users` alias)
- `POST /api/auth/register` — Register a new student account
- `POST /api/auth/login` — Authenticate and receive a JWT
- `GET /api/auth/me` — Get current authenticated user (Protected)

### Notices (`/api/notices`)
- `GET /api/notices` — List notices with optional `?category=` and `?search=` filters (Protected)
- `GET /api/notices/:id` — Get single notice details (Protected)
- `POST /api/notices` — Create notice (Admin only)
- `PUT /api/notices/:id` — Update notice (Admin only)
- `DELETE /api/notices/:id` — Delete notice (Admin only)

### Events (`/api/events`)
- `GET /api/events` — List events with remaining seats and registration status (Protected)
- `GET /api/events/my-registrations` — List current student's event registrations (Protected)
- `POST /api/events/:id/register` — Register for an event atomically (Protected)
- `DELETE /api/events/:id/register` — Cancel registration and restore seat (Protected)
- `POST /api/events` — Create event (Admin only)
- `PUT /api/events/:id` — Update event (Admin only)
- `DELETE /api/events/:id` — Delete event (Admin only)

### Complaints (`/api/complaints`)
- `POST /api/complaints` — Submit a new complaint (Protected)
- `GET /api/complaints/mine` — List current user's complaints (Protected)
- `GET /api/complaints` — List all complaints with user info (Admin only)
- `PATCH /api/complaints/:id/status` — Update complaint status & admin remark (Admin only)

### Resources (`/api/resources`)
- `GET /api/resources` — List academic resources (Protected)
- `POST /api/resources` — Create resource (Admin only)
- `PUT /api/resources/:id` — Update resource (Admin only)
- `DELETE /api/resources/:id` — Delete resource (Admin only)

### Announcements (`/api/announcements`)
- `GET /api/announcements` — List announcements (Protected)
- `POST /api/announcements` — Create announcement (Admin only)
- `PUT /api/announcements/:id` — Update announcement (Admin only)
- `DELETE /api/announcements/:id` — Delete announcement (Admin only)

### Notifications (`/api/notifications`)
- `GET /api/notifications` — List broadcast and personal notifications with `isRead` flag (Protected)
- `POST /api/notifications/mark-read` — Mark notifications as read for current user (Protected)

### Profile (`/api/profile`)
- `GET /api/profile` — Fetch current user's profile (Protected)
- `PUT /api/profile` — Update `name`, `department`, `year`, and `phone` (Protected)
- `PUT /api/profile/password` — Change password after verifying current password (Protected)
