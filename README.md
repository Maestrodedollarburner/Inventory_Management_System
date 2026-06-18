# TaskInventory Pro

A production-ready **Task & Inventory Management Web Application** built with React, Node.js, Express, and MongoDB.

## Features

- **Authentication**: Login, registration, password reset, email verification, JWT + refresh tokens
- **Role-Based Access**: Admin, Manager, and Staff roles with granular permissions
- **Dashboard**: Real-time stats, charts (Chart.js), activity feed, notifications
- **Task Management**: CRUD, assignments, priorities, deadlines, comments, attachments, progress tracking
- **Inventory Management**: Products, SKU/barcode, categories, suppliers, stock movements, low-stock alerts
- **Notifications**: Real-time via Socket.io (task assignments, completions, overdue, low stock)
- **Reports**: Task performance, inventory status, productivity, activity logs — export to PDF & Excel
- **UI/UX**: Modern SaaS design, dark/light mode, Framer Motion animations, fully responsive

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Tailwind CSS 4, Framer Motion, Chart.js |
| Backend | Node.js, Express.js, Socket.io |
| Database | MongoDB (Mongoose) |
| Auth | JWT, bcrypt, role-based authorization |

## Prerequisites

- Node.js 18+
- MongoDB running locally (or update `MONGODB_URI` in `backend/.env`)

## Quick Start

### 1. Install dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment

Copy `backend/.env.example` to `backend/.env` and adjust as needed.

### 3. Seed the database

```bash
cd backend && npm run seed
```

### 4. Start the backend

```bash
cd backend && npm run dev
```

Server runs at `http://localhost:5000`

### 5. Start the frontend

```bash
cd frontend && npm run dev
```

App runs at `http://localhost:5173`

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@taskinventory.com | Admin123! |
| Manager | manager@taskinventory.com | Manager123! |
| Staff | staff@taskinventory.com | Staff123! |

## Project Structure

```
project/
├── backend/
│   ├── src/
│   │   ├── config/       # Database, email config
│   │   ├── controllers/  # Route handlers
│   │   ├── middleware/   # Auth, validation, uploads
│   │   ├── models/       # Mongoose schemas
│   │   ├── routes/       # API routes
│   │   ├── services/     # Business logic
│   │   ├── utils/        # Helpers
│   │   ├── seed.js       # Database seeder
│   │   └── server.js     # Entry point
│   └── uploads/          # File uploads
└── frontend/
    └── src/
        ├── components/   # UI & layout components
        ├── context/      # Auth & theme providers
        ├── hooks/        # Custom hooks
        ├── pages/        # Route pages
        ├── services/     # API & socket clients
        └── types/        # TypeScript interfaces
```

## API Endpoints

| Module | Base Path |
|--------|-----------|
| Auth | `/api/auth` |
| Users | `/api/users` |
| Tasks | `/api/tasks` |
| Inventory | `/api/inventory` |
| Notifications | `/api/notifications` |
| Dashboard | `/api/dashboard` |
| Reports | `/api/reports` |
| Settings | `/api/settings` |

## License

MIT
