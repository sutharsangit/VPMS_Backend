# SecurePass VMS - Visitor Pass Management System

A premium, modern Visitor Pass Management System (VMS) built using the MERN stack (MongoDB, Express.js, React.js, Node.js). 

This portal features custom glassmorphic aesthetics, role-based dashboards (Admin, Receptionist, Employee), visual reporting, full audit trails, and automated verification of all 10 corporate security business rules.

---

## 🌟 Key Features

- **Role-Based Access Control (RBAC)**: Custom panels tailored to Administrator, Front Receptionist, and Employee Host roles.
- **Auto-Running In-Memory Database**: Falls back to an automatic standalone in-memory database server (`mongodb-memory-server`) if no external connection URI is specified, ensuring the project works instantly out-of-the-box.
- **Corporate Business Rules Engine**: Validation checks on 10 strict policies, including:
  1. A visitor cannot have >1 active visit (Pending/Approved/CheckedIn) simultaneously.
  2. Prevention of duplicate visitor registrations on the same date.
  3. Rejection of past visit dates.
  4. Arrival time checks (cannot be in the past for today's visits).
  5. Maximum 3 pending approval requests per host employee to prevent backlog.
  6. Check-ins are blocked unless employee approved.
  7. Block double check-in for already checked-in guests.
  8. Chronological verification (Check-out must follow check-in time).
  9. Block check-in for explicitly rejected visitors.
  10. Automated exclusions of cancelled visits from active visitor grids.
- **Interactive Reports Dashboard**: Customizable range filters (Today, This Week, Custom Date Range) with modern, custom CSS metrics and department frequency charts.
- **Pass Badge Generator**: Generates high-fidelity, printable visitor pass cards containing name, schedule, host details, and custom QR codes.
- **Audit Logs**: Traceable timeline logging actions, dates, and actors.

---

## ⚙️ Environment Configuration

By default, the backend runs on port `5000` and automatically initiates an in-memory MongoDB server. To override this with production configurations, create a `.env` file in the `Backend` directory:

```env
PORT=5000
JWT_SECRET=your_super_secret_jwt_key
MONGODB_URI=mongodb+srv://your_username:your_password@cluster.mongodb.net/visitor_pass_db
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.0 or higher recommended)
- Optional: MongoDB installed locally (defaults to in-memory if absent)

### Step 1: Install & Start Backend Server
```bash
cd Backend
npm install
npm start
```
*The database will auto-seed 4 default accounts on startup if empty (see Seeding section below).*

### Step 2: Install & Start Frontend Client
Open a new terminal window:
```bash
cd Frontend
npm install
npm run dev
```
*Open `http://localhost:5173` in your browser to view the application.*

---

## 🔑 Evaluation Seeding Accounts

To test the role workflows immediately, the server seeds these default credentials on its first run:

| Role | Email Address | Password | Description |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@visitorpass.com` | `admin123` | CRUD user accounts, view reports, audit log trail. |
| **Receptionist** | `receptionist@visitorpass.com` | `recep123` | Register visitors, trigger check-in/out, print badges. |
| **Employee Host** | `employee@visitorpass.com` | `emp123` | View host queues, approve or reject visits with remarks. |
| **Employee Host 2**| `employee2@visitorpass.com`| `emp123` | Alternative host employee in Human Resources. |

*You can also click on the Quick-Login widgets at the login screen to auto-fill these credentials.*

---

## 🧪 Running Automated Business Logic Tests

We have created an automated test script that programmatically validates all business rules (date limits, duplicates, double check-ins, employee approval gates, etc.).

To execute the test suite:
```bash
cd Backend
node verify-rules.js
```

---

## 📖 Brief API Documentation

All request bodies and responses communicate via JSON. Private routes require a `Bearer <token>` string inside the `Authorization` header.

### 🔐 Authentication Endpoints
- **`POST /api/auth/login`**: Authenticate email/password. Returns JWT token and user info.
- **`GET /api/auth/me`**: Fetch credentials of the active bearer token.

### 👥 User Administration Endpoints
- **`GET /api/users`**: List all user accounts (Admin only).
- **`POST /api/users`**: Register a new user (Admin only).
- **`PUT /api/users/:id`**: Update account details (Admin only).
- **`DELETE /api/users/:id`**: Delete account (Admin only).
- **`GET /api/users/employees`**: Retrieve list of active host employees for dropdown selection.

### 📋 Visitor Management Endpoints
- **`GET /api/visitors`**: Search and query visitor list. Filterable by `visitorName`, `employeeName`, `date`, `status`, and `active` flag.
- **`POST /api/visitors`**: Create a visitor request (Receptionist only). Enforces Rules 1, 2, 3, 4, and 5.
- **`PUT /api/visitors/:id/status`**: Approve or Reject requests (Employee only). Requires `remarks` on rejection.
- **`PUT /api/visitors/:id/checkin`**: Check-in visitor (Receptionist only). Enforces Rules 6, 7, and 9.
- **`PUT /api/visitors/:id/checkout`**: Check-out visitor (Receptionist only). Enforces Rule 8.
- **`PUT /api/visitors/:id/cancel`**: Cancel visitor request.

### 📊 Audits & Reporting Endpoints
- **`GET /api/reports/dashboard`**: Fetch count metrics (Pending, Inside, Scheduled) tailored to the caller role.
- **`GET /api/reports/statistics`**: Date range filtered statistics and department loads (Admin only).
- **`GET /api/reports/activity-history`**: Chronological list of last 100 system audit records (Admin only).

---

## ☁️ Deployment Configurations

Because the project is structured with separate directories, configure the deployment settings as follows:

### 1. Backend Web Service (Render)
When setting up a **Web Service** on [Render](https://render.com/), link your GitHub repository and set these values in **Advanced settings**:
- **Root Directory**: `Backend`
- **Build Command**: `npm install`
- **Start Command**: `node server.js`
- **Environment Variables**:
  - `JWT_SECRET`: (Generate a secure random string)
  - `MONGODB_URI`: (Your MongoDB Atlas connection URI)

### 2. Frontend Hosting (Vercel)
When setting up a new project on [Vercel](https://vercel.com/), select your GitHub repository and use these configurations:
- **Framework Preset**: `Vite`
- **Root Directory**: `Frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_API_URL`: (Your deployed Render backend URL, e.g., `https://your-backend.onrender.com/api`)

