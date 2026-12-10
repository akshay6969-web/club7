# Club 7 — Football E-Commerce & Membership Platform

Club 7 is a full-stack MERN project for football merchandise, jersey collections and customer memberships. It combines a black-and-gold storefront with a protected administration interface.

![React](https://img.shields.io/badge/React-frontend-61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-backend-339933)
![MongoDB](https://img.shields.io/badge/MongoDB-database-47A248)

**Status:** Active development.

## Storefront design previews

These images are design references, not evidence that every storefront screen is deployed.

| Homepage | Collections |
| --- | --- |
| ![Homepage design](docs/screenshots/homepage.jpg) | ![Collections design](docs/screenshots/collections.jpg) |
| Login | Registration |
| ![Login design](docs/screenshots/login.jpg) | ![Signup design](docs/screenshots/signup.jpg) |
| Club jerseys | Retro jerseys |
| ![Club jersey design](docs/screenshots/club-jerseys.jpg) | ![Retro jersey design](docs/screenshots/retro-jerseys.jpg) |

## Administration

![Admin dashboard overview](docs/screenshots/admin-dashboard.jpg)

The dashboard displays collected revenue, active orders, inventory and featured jerseys. It provides entry points for product management and order fulfillment. Customer-level order details have been excluded from this preview.

## Core development features

- Registration, login and email OTP verification
- Password recovery through email OTP
- JWT authentication and customer/admin authorization
- Product creation, editing and deletion, including image uploads
- Inventory monitoring and featured products
- Membership tiers: Standard, Gold and Elite
- Order overview and fulfillment interface

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, CSS |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| Email | Nodemailer, Gmail SMTP |
| Uploads | Multer |
| Development | Git, GitHub |

## System architecture

```mermaid
flowchart TD
    A[Customer or admin] --> B[React frontend]
    B -->|REST API| C[Express backend]
    C --> D[(MongoDB)]
    C --> E[Gmail SMTP]
    C --> F[Product image storage]
```

## Project structure

High-level structure based on the development history:

- `frontend/` — customer and administrator interfaces
- `backend/` — routes, controllers, models, middleware and configuration
- `docs/screenshots/` — project documentation images

## Database

| Collection | Purpose |
| --- | --- |
| users | Customer and admin identities, memberships and verification status |
| otps | Temporary hashed verification and password reset codes |
| products | Jersey catalog and inventory |

The latest dashboard also displays order records; the current order schema has not been included in this documentation.

## Local development

Requirements: Node.js, npm and a running MongoDB instance.

```bash
git clone https://github.com/akshay6969-web/club7.git
cd club7
cd backend
npm install
npm run dev
```

In a separate terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Configure the backend's local environment before starting it. Known configuration includes `PORT`, `MONGODB_URI`, `JWT_SECRET` and Gmail SMTP credentials (use the variable names specified in the current email configuration). Never commit actual secrets or the local .env file.

The development API has used port 5000; open the frontend URL printed by Vite.

## API overview

Known API routes from the authentication and product development stages:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | /api/auth/register | Register |
| POST | /api/auth/verify-email | Verify email |
| POST | /api/auth/resend-otp | Request new verification OTP |
| POST | /api/auth/login | Sign in |
| GET | /api/auth/me | Authenticated profile |
| POST | /api/auth/forgot-password | Request reset OTP |
| POST | /api/auth/verify-reset-otp | Verify reset OTP |
| POST | /api/auth/reset-password | Reset password |
| GET | /api/products | Public catalog |
| GET | /api/products/admin | Admin catalog |
| POST | /api/products | Create product (admin) |
| PUT | /api/products/:id | Update product (admin) |
| DELETE | /api/products/:id | Delete product (admin) |

Consult the current route files for any changes and additional order endpoints.

## Security

The project uses password hashing, expiring hashed OTPs, JWT authentication, backend role checks, request rate limiting and CORS configuration. Security is an ongoing development effort; these measures are not a claim of a completed security audit.

## Roadmap

- Google sign-in integration
- Continue improving order and inventory workflows
- Automated testing and security hardening
- Production deployment and monitoring

## Developer

[Akshay — GitHub](https://github.com/akshay6969-web)
