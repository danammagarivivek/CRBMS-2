# Corporate Resource Booking System (CRBMS)

An enterprise-grade, high-availability SaaS application built for managing shared corporate resources (meeting rooms, laptops, 4K projectors, EV shuttles, workstations) with strict double-booking prevention, role-based approvals, automatic check-in auto-releases, and FIFO waitlists.

---

## 🛠 Tech Stack

### Backend
- **Core Framework**: Java 21 & Spring Boot 3.3.4
- **Security & Auth**: Spring Security 6, Google OAuth2 / OIDC Domain Verification (`@company.com`), JWT Access & Refresh Tokens
- **Persistence & Locking**: Spring Data JPA, Hibernate, MySQL 8, Optimistic Locking (`@Version`), Redisson / Redis Distributed Locks
- **Messaging & Schedulers**: Spring Mail (SMTP), `@Scheduled` Cron Jobs for Auto-Release & Waitlist Expiry
- **Documentation**: OpenAPI 3.0 / Swagger UI (`/swagger-ui.html`)

### Frontend
- **Framework**: React 18 / 19 + TypeScript + Vite
- **Styling**: Tailwind CSS + Glassmorphism UX Design
- **State Management**: Redux Toolkit + Axios Interceptors
- **Calendar & Analytics**: React Big Calendar + Recharts + Lucide Icons

---

## 🚀 Quick Start & Local Execution

### 1. Run Backend (Spring Boot)
```bash
cd backend
mvn clean spring-boot:run
```
- Server starts on `http://localhost:8080/api/v1`
- Swagger API Docs: `http://localhost:8080/api/v1/swagger-ui.html`
- H2 Console (in-memory dev): `http://localhost:8080/api/v1/h2-console`

### 2. Pre-Seeded Accounts for Immediate Testing
| Role | Email | Password |
|---|---|---|
| **System Admin** | `admin@company.com` | `Password123!` |
| **Resource Manager** | `manager@company.com` | `Password123!` |
| **Employee** | `employee@company.com` | `Password123!` |

### 3. Run Frontend (React Vite)
```bash
cd frontend
npm install
npm run dev
```
- Open browser at `http://localhost:5173`

---

## 🐳 Docker Deployment
```bash
cd docker
docker-compose up --build
```
This launches MySQL 8, Redis 7, Backend container, and Nginx Frontend container in isolated networks.
