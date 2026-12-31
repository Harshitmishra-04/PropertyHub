# PropertyHub 🏡
### A Full-Stack Real Estate Platform

PropertyHub is a full-stack real estate platform designed to simplify property discovery and management. It provides a centralized experience for browsing property listings, searching and filtering properties, connecting buyers with sellers, and managing real estate activities through role-based dashboards.

The platform is built with **React, TypeScript, Node.js, Express, Prisma, and PostgreSQL**, with an emphasis on modular backend architecture, secure API design, reliable data handling, and maintainable application workflows.

<p align="center">
  <a href="https://property-hub-kappa.vercel.app/"><strong>Live Application</strong></a> •
  <a href="https://github.com/Harshitmishra-04/PropertyHub"><strong>GitHub Repository</strong></a>
</p>

---

## 🚀 Project Overview

PropertyHub aims to bring essential real estate operations into one platform.

Users can explore available properties, apply search filters, save their favorite listings, compare properties, and submit enquiries. Property owners can manage their listings and handle enquiries, while administrators can moderate platform activity and monitor application-level analytics.

The application follows a **modular monolithic architecture**, keeping related functionality organized into independent backend modules while maintaining a single deployable backend application.

## ✨ Key Features

### 🏠 Property Discovery
- Browse available property listings.
- Search, filter, and sort properties.
- Server-side pagination for property results.
- View detailed property information.
- Explore properties through a centralized listing experience.

### 👤 Authentication & Authorization
- User authentication using JSON Web Tokens (JWT).
- Role-aware access control.
- Protected application routes and API endpoints.
- Ownership-based authorization for property and lead operations.
- Server-side validation of sensitive operations.

### 📋 Property Management
- Create and manage property listings.
- Update and delete listings according to ownership permissions.
- Maintain property information through backend APIs.
- Support seller workflows for managing listed properties.

### ❤️ User Engagement
- Save favorite properties.
- Compare property listings.
- Track recently viewed properties.
- Submit property reviews.
- Mark reviews as helpful.
- Send enquiries to property owners.

### 📊 Seller Dashboard
- View and manage owned property listings.
- Access enquiries associated with owned properties.
- Monitor lead activity and dashboard summaries.
- Manage leads through ownership-aware authorization.

### 🛡️ Admin Dashboard
- Moderate property listings.
- Review pending listings.
- Access administrative property-management workflows.
- View dashboard analytics and aggregated platform statistics.
- Manage administrative listing and user workflows.

### ⚙️ Backend Reliability
- Modular backend organization.
- Centralized request validation and error handling.
- Structured logging and request identification.
- Health and readiness endpoints.
- API rate limiting and request-size controls.
- Database migrations and integration testing.

---

## 🧰 Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JSON Web Tokens (JWT) |
| API Architecture | REST APIs |
| Validation | Zod |
| Testing | Automated backend and frontend tests |
| Version Control | Git, GitHub |
| CI | GitHub Actions |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |

---

## 🏗️ Architecture

PropertyHub uses a modular monolithic architecture.

The frontend communicates with the backend through REST APIs. The backend separates application functionality into feature-oriented modules, while Prisma provides database access through PostgreSQL.

### High-Level Architecture

```text
                   ┌──────────────────────┐
                   │       Users          │
                   │ Buyer / Seller /     │
                   │ Administrator        │
                   └──────────┬───────────┘
                              │
                              ▼
                   ┌──────────────────────┐
                   │    React Frontend    │
                   │   TypeScript + Vite  │
                   └──────────┬───────────┘
                              │
                         REST APIs
                              │
                              ▼
                   ┌──────────────────────┐
                   │    Express Backend   │
                   │      TypeScript      │
                   └──────────┬───────────┘
                              │
                              ▼
                   ┌──────────────────────┐
                   │   Feature Modules    │
                   │                      │
                   │  Authentication      │
                   │  Users               │
                   │  Properties          │
                   │  Leads               │
                   │  Reviews             │
                   │  Favorites           │
                   │  Comparisons         │
                   │  Recent Views        │
                   │  Dashboards          │
                   └──────────┬───────────┘
                              │
                              ▼
                   ┌──────────────────────┐
                   │    Prisma ORM        │
                   └──────────┬───────────┘
                              │
                              ▼
                   ┌──────────────────────┐
                   │    PostgreSQL        │
                   └──────────────────────┘
```

### Backend Design

The backend is organized around feature-specific modules.

Each module is responsible for its relevant application logic, with service layers handling business operations and database interactions.

Shared infrastructure provides common functionality such as:
- Authentication and authorization.
- Request validation.
- Error handling.
- Logging.
- Database access.
- Security middleware.

This structure makes the codebase easier to maintain, test, and extend without introducing unnecessary microservice complexity.

---

## 🔐 Security & Data Integrity

Security and reliable data handling are important parts of the platform.

The application incorporates:

- JWT-based authentication.
- Role-aware authorization.
- Property ownership checks for protected operations.
- Server-side request validation.
- Rate limiting for API protection.
- Request payload size restrictions.
- Environment-based configuration for sensitive credentials.
- Atomic database operations where appropriate.
- Database constraints and migrations for data integrity.
- Automated tests for security-sensitive API behavior.

Authorization decisions are enforced on the backend rather than relying only on frontend visibility or route protection.

---

## 🗄️ Database

PropertyHub uses PostgreSQL as its relational database and Prisma as its ORM.

The database supports the platform's core workflows, including:

- User accounts and roles.
- Property listings.
- Property enquiries and leads.
- Favorites.
- Property comparisons.
- Reviews and helpful votes.
- Recently viewed properties.

Prisma migrations are used to manage database schema changes and maintain consistency across development and deployment environments.

---

## 🧪 Testing & Continuous Integration

The project uses automated testing and CI workflows to improve reliability.

The development workflow includes:

- Backend API tests.
- Authentication and authorization tests.
- Security-related tests.
- PostgreSQL integration tests.
- Frontend tests.
- TypeScript checks.
- Production build checks.
- Prisma schema validation.
- Linting and code-quality checks.

GitHub Actions runs automated checks as part of the repository's CI workflow. Database integration checks use a disposable PostgreSQL environment so that database-dependent tests can run in CI.

---

## 🌐 Live Deployment

| Component | Platform | Link |
|---|---|---|
| Frontend | Vercel | [Open PropertyHub](https://property-hub-kappa.vercel.app/) |
| Backend | Render | [Backend Service](https://propertyhub-zl14.onrender.com) |
| Source Code | GitHub | [View Repository](https://github.com/Harshitmishra-04/PropertyHub) |

The frontend and backend are deployed independently, allowing each application component to be built and maintained separately.

---

## 💻 Local Development Setup

Follow these steps to run PropertyHub locally.

### Prerequisites

Make sure you have installed:

- Node.js (LTS version recommended).
- npm.
- PostgreSQL.
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/Harshitmishra-04/PropertyHub.git
cd PropertyHub
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd server
npm install
```

### 4. Configure environment variables

Create the required environment files using the repository's environment examples and configuration.

The backend requires appropriate configuration for:
- PostgreSQL database connection.
- JWT authentication secret.
- Server port.
- Frontend origin / CORS configuration.
- Any optional external service integrations.

**Important:** Never commit `.env` files, database credentials, API keys, JWT secrets, or other private configuration values.

### 5. Configure the database

Make sure PostgreSQL is running and that your database connection is configured correctly.

Generate the Prisma client and apply the required migrations using the backend's configured Prisma workflow.

```bash
npx prisma generate
npx prisma migrate dev
```

Run these commands from the backend directory when the project's Prisma configuration is located there.

### 6. Start the backend

Use the development script defined in the backend's `package.json`.

```bash
npm run dev
```

### 7. Start the frontend

Open another terminal, return to the project root, and run the frontend development script.

```bash
npm run dev
```

The frontend and backend should now be running locally with their respective environment configurations.

> If the scripts or environment variable names differ in your local checkout, use the corresponding entries in the root and `server/package.json` files and the provided environment examples.

---

## 📁 Project Structure

The repository is organized into separate frontend and backend areas.

```text
PropertyHub/
│
├── src/
│   ├── components/
│   ├── contexts/
│   ├── pages/
│   ├── services/
│   └── ...
│
├── server/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── properties/
│   │   │   ├── leads/
│   │   │   ├── reviews/
│   │   │   ├── favorites/
│   │   │   ├── comparisons/
│   │   │   └── dashboards/
│   │   ├── ...
│   │
│   ├── prisma/
│   ├── tests/
│   └── ...
│
├── .github/
│   └── workflows/
│
├── package.json
└── README.md
```

*This is a simplified architectural overview; individual files and folders may differ as the project evolves.*

---

## 🎯 Engineering Challenges & Learnings

Building PropertyHub has involved solving practical full-stack engineering problems, including:

- Designing a modular backend instead of placing all business logic in a single application layer.
- Implementing server-side search, filtering, sorting, and pagination.
- Enforcing resource ownership and role-based authorization.
- Maintaining reliable relationships between users, properties, and enquiries.
- Handling database schema changes through Prisma migrations.
- Improving API reliability through validation, error handling, logging, and health checks.
- Building dashboard analytics using database-backed aggregations.
- Integrating automated testing and PostgreSQL-backed CI workflows.
- Separating frontend and backend deployment workflows.

These engineering decisions are intended to make the application more maintainable, secure, and suitable for further development.

---

## 🛣️ Future Improvements

PropertyHub is an actively evolving project. Planned improvements include:

- More reliable property image storage and media management.
- Improved location selection and map-based property discovery.
- Further pagination and performance improvements across dashboard workflows.
- More relevant property search and filtering.
- Saved searches and property notifications.
- Improved search-engine optimization.
- More detailed seller analytics and lead-conversion insights.
- Additional accessibility and responsive-design improvements.

---

## 👨‍💻 Author

**Harshit Mishra**

BE – Computer Science and Engineering (Artificial Intelligence & Machine Learning)

Chitkara University

- GitHub: [Harshitmishra-04](https://github.com/Harshitmishra-04)

---

## 📄 License

This project is developed for educational and portfolio purposes.

A formal open-source license can be added to the repository if the project is intended to be reused, modified, or distributed by others.