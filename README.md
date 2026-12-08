# CampusCare

**Smart Campus Complaint & Instant Response Management System**  
*Report. Respond. Resolve.*

CampusCare is a centralized full-stack web application built for college campuses so students can quickly report campus issues and track resolution in real time, while the **Technician Head** and **Vice Principal** view, prioritize, and resolve complaints from dedicated dashboards backed by a shared **MySQL** database.

---

## Technology Stack

- **Frontend (VS Code — Port `5173`):** React.js, Vite, JavaScript, CSS, React Router, Lucide Icons
- **Backend (IntelliJ IDEA — Port `5000`):** Node.js, Express.js, REST API, JWT (`httpOnly` cookie + Bearer token), `bcryptjs`, Helmet, CORS
- **Database (MySQL Workbench):** MySQL 8.x (`mysql2` connection pooling, parameterized SQL queries)
- **Testing & CI:** Jest, Supertest, GitHub Actions

---

## Project Structure

```text
CampusCare/
├── .github/
│   └── workflows/
│       └── ci.yml
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   └── env.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── complaintController.js
│   │   │   └── statsController.js
│   │   ├── database/
│   │   │   ├── createStudent.js
│   │   │   ├── initDb.js
│   │   │   └── seed.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   ├── errorMiddleware.js
│   │   │   └── validateMiddleware.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── complaintRoutes.js
│   │   │   └── statsRoutes.js
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   ├── complaintService.js
│   │   │   └── statsService.js
│   │   ├── utils/
│   │   │   └── constants.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── helpers/
│   │   │   ├── mockDb.js
│   │   │   └── testDbControl.js
│   │   ├── auth.test.js
│   │   ├── complaints.test.js
│   │   ├── health.test.js
│   │   ├── setup.js
│   │   └── stats.test.js
│   ├── .env.example
│   ├── jest.config.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── database/
│   └── schema.sql
├── .gitignore
└── README.md
```

---

## User Roles (Strictly Three)

1. **STUDENT (`STUDENT`)**
   - Report new campus complaints across 8 categories with location, description, and urgency level.
   - View personal complaint statistics (Total, Pending, In Progress, Resolved).
   - Track real-time status updates and full status history for own complaints only.
2. **TECHNICIAN HEAD (`TECHNICIAN_HEAD`)**
   - View all student complaints across campus with full student details.
   - Accept complaints, mark as In Progress, and mark as Resolved with remarks.
   - Invalid status transitions (e.g., jumping straight from `PENDING` to `RESOLVED` or reverting `RESOLVED` back to `PENDING`) are blocked by backend validation.
3. **VICE PRINCIPAL (`VICE_PRINCIPAL`)**
   - View all student complaints plus High-Urgency count.
   - Search by Complaint ID, filter by category and status, and monitor unresolved complaints.
   - Update complaint status and mark complaints as resolved.

---

## Demo Login Credentials (Hackathon Evaluation)

All seeded demo accounts use the password **`Campus@2026`** (stored as bcrypt hashes in MySQL):

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Student** | Aarav Sharma (`22CSE041`) | `aarav.student@campuscare.edu` | `Campus@2026` |
| **Student** | Priya Nair (`22ECE019`) | `priya.student@campuscare.edu` | `Campus@2026` |
| **Technician Head** | Rajesh Kumar (`STAFF-TECH-01`) | `tech.head@campuscare.edu` | `Campus@2026` |
| **Vice Principal** | Dr. Meenakshi Iyer (`STAFF-VP-01`) | `vice.principal@campuscare.edu` | `Campus@2026` |

> Selecting the wrong role tab on the login page is rejected by the backend (`403 Forbidden`).

---

## Setup & Execution Instructions

### 1. Database Setup (MySQL Workbench / CLI)

1. Ensure MySQL Server is running on port `3306`.
2. Either run `database/schema.sql` directly inside **MySQL Workbench**, or run via backend scripts after creating `backend/.env`:
   ```bash
   cd backend
   cp .env.example .env
   # Edit .env with your MySQL DB_USER, DB_PASSWORD, and a secure JWT_SECRET
   npm run db:init
   npm run db:seed
   ```

#### Creating Additional Student Accounts for Testing

No public registration route is exposed. To add more student accounts for testing:

```bash
cd backend
npm run create-student -- \
  --name="Karthik Reddy" \
  --register="23MECH012" \
  --department="Mechanical Engineering" \
  --year="2nd Year" \
  --mobile="9876543299" \
  --email="karthik.student@campuscare.edu" \
  --password="Student@2026"
```

---

### 2. Backend Execution (IntelliJ IDEA)

1. Open `~/Documents/CampusCare/backend` in **IntelliJ IDEA**.
2. Create `backend/.env` from `backend/.env.example` and configure:
   - `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=campuscare_db`
   - `JWT_SECRET` (at least 32 characters)
3. Install dependencies and start the API server on port `5000`:
   ```bash
   npm install
   npm run dev
   ```
4. Health check: `GET http://localhost:5000/api/health`

---

### 3. Frontend Execution (Visual Studio Code)

1. Open `~/Documents/CampusCare/frontend` in **Visual Studio Code**.
2. Install dependencies and start the Vite dev server on port `5173`:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser. Vite proxies all `/api/*` requests to `http://localhost:5000`.

---

## Automated Testing

Run the Jest + Supertest backend suite:

```bash
cd backend
npm test
```

To execute the same suite against a live MySQL instance configured in `backend/.env`:

```bash
cd backend
RUN_REAL_DB_TESTS=true npm test
```

Build the frontend production bundle:

```bash
cd frontend
npm run build
```
# compus-care
