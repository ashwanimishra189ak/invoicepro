# InvoicePro — Freelancer & Creator GST Billing & Analytics SaaS

<p align="left">
  <img src="https://img.shields.io/badge/MongoDB-7%20%2F%20Mongoose%209-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Express-5.3-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Node.js-20%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Recharts-Analytics-8884D8?style=for-the-badge" alt="Recharts" />
  <img src="https://img.shields.io/badge/Auth-JWT%20%2B%20bcrypt-6366F1?style=for-the-badge" alt="JWT Auth" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker Compose" />
</p>

A full-stack **MERN** (**MongoDB, Express 5, React 19 + Vite, Node.js**) GST invoicing, client directory, and revenue analytics SaaS built for freelancers, creators, and independent studios — featuring JWT-protected multi-tenant data isolation, server-side GST billing calculations, real-time Recharts dashboards, CSV export, and printable tax invoices with UPI payment metadata.

---

## System Architecture

```mermaid
flowchart LR
    Browser["React 19 + Vite UI (:5173)"] -->|"HTTPS / JSON + Bearer JWT"| API["Express 5 REST API (:5000)"]
    API -->|"JWT Verify & bcrypt Hash"| Auth["Auth & Profile Middleware"]
    API -->|"Mongoose ODM"| DB[("MongoDB (:27017)\nUsers · Clients · Invoices")]
    API -->|"Aggregated KPIs & Monthly Totals"| Dash["Recharts Analytics Dashboard"]
    Browser -->|"window.print() & Blob Export"| Docs["Printable GST Invoice / CSV Report"]
```

---

## Key Engineering Highlights

- **JWT Multi-Tenant Auth & Business Branding (`backend/server.js`):** Secures passwords with `bcryptjs` (10 salt rounds) and signs 7-day JWTs, scoping all client, invoice, and analytics queries by `req.userId`. Stores business `gstin`, `address`, and `upiId` for automatic invoice branding.
- **Server-Side GST Computation & Sequential Numbering:** Computes line-item subtotals, configurable GST percentages (`gstAmount`), and grand totals (`total`) server-side while assigning sequential per-user invoice numbers (`INV-YYYY-101+`).
- **Live Revenue Analytics & Automatic Overdue Detection (`/api/analytics`):** Aggregates **Total Billed**, **Collected (Paid)**, **Pending**, and **Overdue** KPIs alongside monthly revenue series and status breakdowns rendered with **Recharts** (`BarChart` and `PieChart`).
- **Saved Client Auto-Fill & Export Workflows (`frontend/src/App.jsx`):** Supports saved client directory auto-fill on invoice creation, instant client/invoice search and status filtering (`All`, `Paid`, `Pending`, `Overdue`), one-click CSV export (`InvoicePro_Report.csv`), and print-ready tax invoice modals (`@media print`).

---

## Quickstart

### Option 1: Docker Compose (MongoDB + Backend + Frontend)

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
docker compose up -d --build
```

Useful operational commands:

```bash
# Check container status
docker compose ps

# Follow API and web logs
docker compose logs -f backend frontend

# Tear down containers and database volume
docker compose down -v
```

Services started:
- **Frontend UI:** `http://localhost:5173`
- **Backend REST API:** `http://localhost:5000`
- **MongoDB:** `mongodb://localhost:27017/invoicepro`

### Option 2: Local Development (Node.js + MongoDB)

**1. Start Backend (`backend/`):**

```bash
cd backend
cp .env.example .env
npm install
npm start
```

**2. Start Frontend (`frontend/`):**

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

---

## REST API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register user account & issue 7-day JWT |
| `POST` | `/api/auth/login` | Public | Authenticate credentials & issue JWT |
| `GET` | `/api/auth/profile` | Bearer JWT | Fetch current creator/business profile |
| `PUT` | `/api/auth/profile` | Bearer JWT | Update name, business name, GSTIN, UPI ID, address |
| `GET` | `/api/clients` | Bearer JWT | List saved clients |
| `POST` | `/api/clients` | Bearer JWT | Create a client record |
| `DELETE` | `/api/clients/:id` | Bearer JWT | Delete a client record |
| `GET` | `/api/invoices` | Bearer JWT | List user invoices sorted newest-first |
| `POST` | `/api/invoices` | Bearer JWT | Create invoice with server-side GST calculation |
| `PATCH` | `/api/invoices/:id/status` | Bearer JWT | Toggle invoice status (`Paid` / `Unpaid`) |
| `DELETE` | `/api/invoices/:id` | Bearer JWT | Delete an invoice |
| `GET` | `/api/analytics` | Bearer JWT | Return revenue KPIs, status counts, and monthly series |

---

## Folder Structure

```text
.
├── .gitignore
├── README.md
├── docker-compose.yml
├── package.json
├── backend/
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── package.json
│   └── server.js
└── frontend/
    ├── .dockerignore
    ├── .env.example
    ├── .gitignore
    ├── .oxlintrc.json
    ├── Dockerfile
    ├── index.html
    ├── nginx.conf
    ├── package.json
    ├── vite.config.js
    ├── public/
    └── src/
        ├── App.css
        ├── App.jsx
        ├── index.css
        └── main.jsx
```
