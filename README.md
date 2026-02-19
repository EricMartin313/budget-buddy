# Budget Buddy

A full-stack personal finance tracking mobile app built with **React Native (Expo)** and a **Node.js REST API**.  
Budget Buddy allows users to track income and expenses, organize spending by category, and visualize financial trends — all from their phone.

**Tech:** React Native (Expo) · Node.js · Express · MySQL · JWT

---

## Why Budget Buddy?

Budget Buddy was built as a personal project to demonstrate production-style mobile app architecture:
secure authentication, persistent state management, real data visualization, and a clean separation between UI, business logic, and backend services.

The goal was to create something that feels like a real-world app and not just a demo while practicing modern full-stack development patterns.

---

## Screenshots

> **Auth Flow** — Welcome · Login · Register
<p align="center">
  <img src="docs/screenshots/welcome.png" width="220" />
  <img src="docs/screenshots/login.png" width="220" />
  <img src="docs/screenshots/register.png" width="220" />
</p>

> **Main App** — Dashboard · Analytics · All Transactions
<p align="center">
  <img src="docs/screenshots/dashboard.png" width="220" />
  <img src="docs/screenshots/analytics.png" width="220" />
  <img src="docs/screenshots/transactions.png" width="220" />
</p>

> **Transactions** — Add Transaction · Edit Transaction · Dark Mode
<p align="center">
  <img src="docs/screenshots/addTransaction.png" width="220" />
  <img src="docs/screenshots/editTransaction.png" width="220" />
  <img src="docs/screenshots/analyticsDark.png" width="220" />
</p>

---

## Features

- **Secure Authentication** — JWT-based login and registration with bcrypt password hashing and token expiration
- **Data Validation & Integrity** — Request validation and user-scoped data access on all protected routes
- **Transaction Management** — Add, edit, and delete income and expense entries with date and category tagging
- **Custom Categories** — User-defined, color-coded categories with optional monthly budget limits
- **Analytics Dashboard** — Visualize spending by category with interactive charts and balance summaries
- **Dark Mode** — Light and dark themes with persisted user preference
- **Resilient UI States** — Graceful handling of loading, error, and empty states throughout the app
- **API Security Middleware** — Rate limiting, CORS configuration, and secure HTTP headers

---

## Engineering Decisions

- **JWT Authentication** for stateless, scalable backend sessions
- **Centralized Axios Service** with interceptors for authentication headers and error handling
- **React Context API** chosen over Redux for simpler, scoped global state (auth + theme)
- **Sequelize ORM** used to enforce relational consistency and model associations
- **Expo Framework** leveraged for rapid iteration while maintaining native performance

---

## Tech Stack

### Mobile (`/mobile`)
| Technology | Purpose |
|---|---|
| React Native 0.81 + Expo SDK 54 | Cross-platform mobile framework |
| React Navigation (Stack + Bottom Tabs) | Screen navigation |
| React Native Paper (Material Design 3) | UI component library |
| Axios | HTTP client with request/response interceptors |
| AsyncStorage | Persistent token and session storage |
| react-native-chart-kit + react-native-svg | Charts and data visualization |
| Context API | Global auth and theme state management |

### Backend (`/backend`)
| Technology | Purpose |
|---|---|
| Node.js + Express 4.18 | REST API server |
| Sequelize ORM + MySQL 2 | Database modeling and queries |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT generation and validation |
| Joi | Request body validation |
| Helmet + CORS + express-rate-limit | Security middleware |
| Winston + Morgan | Structured logging |

---

## Architecture Overview

```
budget-buddy/
├── backend/                  # Express REST API
│   └── src/
│       ├── config/           # Database connection, logger
│       ├── middleware/       # Auth (JWT), validation, error handling
│       ├── models/           # Sequelize models: User, Category, Transaction
│       └── routes/           # authRoutes, transactionRoutes, categoryRoutes
│
└── mobile/                   # Expo React Native app
    └── src/
        ├── config/           # API base URL (set via .env)
        ├── context/          # AuthContext, ThemeContext
        ├── screens/          # Dashboard, Analytics, Transactions, Auth screens
        ├── services/         # apiService — all Axios API calls
        └── theme/            # Color palette and shared styles
```

**Data flow:** The mobile app authenticates via the backend and receives a JWT, which is stored in AsyncStorage and attached as a `Bearer` token on every subsequent API call. All transaction and category data is user-scoped on the backend via the authenticated user ID from the token.

**Database relationships:**
- `User` → has many `Categories` (user-specific categories)
- `User` → has many `Transactions`
- `Category` → has many `Transactions` (optional — transactions can be uncategorized)

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [MySQL](https://dev.mysql.com/downloads/) 8.0+
- [Expo Go](https://expo.dev/go) app on your phone (iOS or Android)
- npm or yarn

---

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/budget-buddy.git
cd budget-buddy
```

---

### 2. Backend Setup

```bash
cd backend
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Open `.env` and fill in your MySQL credentials:

```env
PORT=3001
NODE_ENV=development
DB_HOST=localhost
DB_PORT=3306
DB_NAME=budget_buddy_dev
DB_USER=root
DB_PASS=your_mysql_password
JWT_SECRET=replace_this_with_a_long_random_string
```

Create the MySQL database:

```sql
mysql -u root -p
CREATE DATABASE budget_buddy_dev;
EXIT;
```

Start the server:

```bash
npm run dev
```

The API will be running at `http://localhost:3001`. The database schema is created and synced automatically on first run.

Confirm it's working:

```bash
curl http://localhost:3001/health
# → { "status": "OK", ... }
```

---

### 3. Mobile Setup

```bash
cd mobile
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Open `.env` and set your machine's local IP address (this is what allows your phone to reach the backend on your same Wi-Fi network):

```env
EXPO_PUBLIC_API_URL=http://192.168.x.x:3001/api/v1
```

> **Finding your IP:**
> - macOS / Linux: `ifconfig | grep "inet "`
> - Windows: `ipconfig`
>
> Use your machine's LAN IP (e.g. `192.168.1.x`), **not** `localhost`.

Start the Expo dev server:

```bash
npx expo start
```

Scan the QR code with the Expo Go app on your phone. Make sure your phone and development machine are on the same Wi-Fi network.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | Port the API server listens on |
| `NODE_ENV` | `development` | Environment mode |
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_NAME` | `budget_buddy_dev` | Database name |
| `DB_USER` | `root` | MySQL username |
| `DB_PASS` | *(empty)* | MySQL password |
| `JWT_SECRET` | — | Secret key for signing JWTs — **required** |

### Mobile (`mobile/.env`)

| Variable | Description |
|---|---|
| `EXPO_PUBLIC_API_URL` | Full URL to the backend API, e.g. `http://192.168.1.x:3001/api/v1` |

---

## API Reference

All endpoints are prefixed with `/api/v1`. Protected routes require an `Authorization: Bearer <token>` header.

### Auth

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register` | No | Create a new user account |
| `POST` | `/auth/login` | No | Log in and receive a JWT |
| `GET` | `/auth/profile` | Yes | Get the current user's profile |

### Transactions

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/transactions` | Yes | Get all transactions (paginated) |
| `POST` | `/transactions` | Yes | Create a new transaction |
| `GET` | `/transactions/:id` | Yes | Get a specific transaction |
| `PUT` | `/transactions/:id` | Yes | Update a transaction |
| `DELETE` | `/transactions/:id` | Yes | Delete a transaction |
| `GET` | `/transactions/summary/monthly` | Yes | Get monthly income/expense summary |

### Categories

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/categories` | Yes | Get all categories for the user |
| `POST` | `/categories` | Yes | Create a new category |
| `GET` | `/categories/:id` | Yes | Get a specific category |
| `PUT` | `/categories/:id` | Yes | Update a category |
| `DELETE` | `/categories/:id` | Yes | Delete a category (blocked if transactions exist) |
| `POST` | `/categories/bulk` | Yes | Create multiple categories at once |

---

## A Note on Database Sync

In development, the server uses Sequelize's `alter: true` option to automatically sync the schema on startup. This applies column additions/changes without dropping data, making local iteration fast. For a production deployment this should be replaced with a proper migration tool such as Sequelize CLI

---

## License

MIT © Eric Martin