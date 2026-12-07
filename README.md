# FinTrack - Personal Finance & Expense Manager

A full-stack portfolio project built with React, Node.js, Express and MySQL.

## Features
- Register and log in with hashed passwords and JWT authentication
- Private dashboard with income, expenses and current balance
- Create, edit and delete transactions
- Categorise income and expenses
- Monthly budget setting and overspending indicator
- Monthly summary API and spending-by-category API
- Responsive interface and basic form validation

## Requirements
- Node.js 20+
- MySQL 8+
- npm

## 1. Create the database
Open MySQL Workbench or your MySQL terminal and run:

```sql
CREATE DATABASE fintrack;
```

Then run the SQL in `backend/database/schema.sql`.

## 2. Configure the backend
```bash
cd backend
copy .env.example .env
npm install
```
On macOS/Linux, use `cp .env.example .env` instead of `copy`.

Edit `backend/.env` and enter your MySQL username, password and a long random JWT secret.

Start the API:
```bash
npm run dev
```
The API runs at `http://localhost:5000`.

## 3. Configure the frontend
Open a second terminal:
```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```
On macOS/Linux, use `cp .env.example .env`.

Open the local URL printed by Vite, usually `http://localhost:5173`.

## 4. Push to GitHub
From the FinTrack project root:
```bash
git init
git add .
git commit -m "Build FinTrack personal finance app"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/fintrack.git
git push -u origin main
```

Do not commit `.env` files. They are ignored by Git.

## API routes
| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/transactions` | List own transactions |
| POST | `/api/transactions` | Create transaction |
| PUT | `/api/transactions/:id` | Update own transaction |
| DELETE | `/api/transactions/:id` | Delete own transaction |
| GET | `/api/dashboard/summary` | Monthly totals and budget |
| PUT | `/api/dashboard/budget` | Set monthly budget |
| GET | `/api/dashboard/categories` | Expense totals by category |

## Security notes
This is a learning/portfolio MVP, not a production banking product. It uses bcrypt password hashing, parameterised SQL queries, JWT authentication, input validation and per-user data scoping. Before production use, add HTTPS, rate limiting, stronger validation, refresh-token/session strategy, audit logging, automated tests and secure deployment secrets. Never connect this app to real bank accounts or store payment-card details.
