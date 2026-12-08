# Backend Practice Project

A modular, scalable, and production-ready REST API boilerplate built with **Node.js**, **Express 5**, **TypeScript**, **PostgreSQL**, **Prisma 7**, **Redis**, and **Zod**.

---

## Tech Stack

- **Runtime:** Node.js (ESM `nodenext`)
- **Framework:** Express 5
- **Language:** TypeScript
- **Database & ORM:** PostgreSQL (Neon) with Prisma 7 (`@prisma/adapter-pg`)
- **Cache & OTP Store:** Redis (`redis`)
- **Validation:** Zod
- **Media Storage:** Cloudinary & Cloudflare R2 (`multer` + `sharp`)
- **Email Service:** Nodemailer (SMTP)
- **Authentication & Security:** bcrypt, cors, cookie-parser
- **Package Manager:** pnpm
- **Dev Runner:** tsx

---

## Project Structure

```text
├── prisma/
│   ├── enum.prisma              # Application enums
│   ├── schema.prisma            # Datasource & client generator configuration
│   └── user.prisma              # User data model
├── src/
│   ├── config/
│   │   ├── cloudinary.ts        # Cloudinary SDK configuration
│   │   ├── env.config.ts        # Environment variable configuration
│   │   ├── prisma.config.ts     # Prisma client instance with connection pooling
│   │   ├── r2.ts                # Cloudflare R2 S3Client configuration
│   │   └── redis.config.ts      # Redis client with reconnect strategy
│   ├── middleware/
│   │   ├── globalErrorHandler.ts# Centralized error handler
│   │   ├── notFound.ts          # 404 Route Not Found handler
│   │   ├── r2_middelware.ts     # Multer memory upload & MIME filter
│   │   └── validateRequest.ts   # Zod request validation middleware
│   ├── modules/
│   │   ├── auth/                # Authentication module (OTP, email, avatar upload)
│   │   └── redis/               # Redis data structures demo endpoints
│   ├── routes/
│   │   └── routes.ts            # Centralized API router (/api/v1)
│   ├── types/
│   │   └── index.ts             # Global TypeScript types
│   ├── utils/
│   │   ├── email/               # Nodemailer transport & templates
│   │   ├── ApiError.ts          # Custom API error class
│   │   ├── ApiResponse.ts       # Standardized response helper
│   │   ├── catchAsync.ts        # Async error wrapper
│   │   ├── cloudinaryStorage.ts # Cloudinary Sharp image upload helper
│   │   ├── imgeUpload.ts        # Unified storage router (Cloudinary / R2)
│   │   └── r2Storage.ts         # R2 Sharp image upload helper
│   ├── app.ts                   # Express application setup
│   └── server.ts                # Server bootstrap, Redis connect & graceful shutdown
├── .env.example                 # Example environment variables
├── package.json                 # Project dependencies & scripts
├── prisma7.config.ts            # Prisma 7 configuration file
└── tsconfig.json                # TypeScript compiler configuration
```

---

## Getting Started

### 1. Prerequisites

- [Node.js](https://nodejs.org/) (v20+ recommended)
- [pnpm](https://pnpm.io/) (`npm i -g pnpm`)
- PostgreSQL database (e.g., [Neon](https://neon.tech/))
- Redis instance (e.g., [Redis Cloud](https://redis.io/) or [Upstash](https://upstash.com/))

### 2. Installation

Clone the repository and install dependencies:

```bash
pnpm install
```

### 3. Environment Configuration

Copy `.env.example` to `.env` and provide your credentials:

```bash
cp .env.example .env
```

Example configuration:

```env
PORT=5000
NODE_ENVIRONMENT=development
DATABASE_URL="postgresql://neondb_owner:password@ep-your-endpoint-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
REDIS_URL="redis://default:password@your-redis-endpoint:15096"
```

### 4. Database Setup

Push the Prisma schema to your PostgreSQL database:

```bash
pnpm exec prisma db push
```

### 5. Running the Application

```bash
# Start in development mode with hot-reload
pnpm dev

# Build for production
pnpm build
```

---

## API Endpoints

All API routes are prefixed under `/api/v1`.

### 1. Health Check
- **Method:** `GET`
- **URL:** `/`

### 2. Auth Module (`/api/v1/auth`)
- **POST `/register`**: Registers a user (supports optional `avatar` file upload), hashes password with `bcrypt`, stores 6-digit OTP in Redis for 5 minutes (`otp:<email>`), and sends a verification email.
- **POST `/login`**: Demo login endpoint.

### 3. Redis Demo Module (`/api/v1/redis-demo`)
- **POST `/set`** & **GET `/get/:key`**: Store and retrieve JSON strings.
- **POST `/set-ttl`** & **GET `/ttl/:key`**: Store values with expiration TTL and inspect remaining seconds.
- **POST `/views/:page`**: Increment atomic page view counter.
- **POST `/user-hash`** & **GET `/user-hash/:userId`**: Store and fetch structured Redis hashes.
- **POST `/logs`**: Push recent activity logs (trimmed to last 10).
- **POST `/likes/:postId`**: Track unique post likers using Redis Sets.
- **DELETE `/delete/:key`**: Delete a cached key.
- **POST `/students/left`**, **POST `/students/right`**, **GET `/students`**, **DELETE `/students/left`**, **DELETE `/students/right`**, **DELETE `/students/remove`**: Redis List queue operations.

---

## Docker Setup

### 1. Build the Backend Image
```bash
docker build -f dockerfile -t backend-practice-app .
```

### 2. Run the Backend Container
```bash
docker run -d -p 5000:5000 --env-file .env --name backend-practice-container backend-practice-app
```

### 3. Run RedisInsight GUI (Optional)
```bash
docker compose -f redis.yml up -d
```
Access RedisInsight in your browser at `http://localhost:5540`.

### 4. Run Full Stack with Docker Compose
Starts Backend (`5000`), PostgreSQL (`5432`), and Redis (`6379`) together:
```bash
docker compose up -d --build
```

---

## CI/CD Pipeline (GitHub Actions)

1. **CI — Code Quality Check (`.github/workflows/ci.yaml`)**
   - Triggers on every push to `main`.
   - Installs dependencies (`pnpm install --frozen-lockfile`), generates Prisma Client, and runs `pnpm build`.

2. **CD — Docker Deploy (`.github/workflows/cd.yaml`)**
   - Runs automatically after `Code Quality Check` succeeds.
   - Builds and pushes the Docker image to Docker Hub, then triggers Render deployment via `RENDER_DEPLOY_HOOK`.
   - Required GitHub Actions Secrets:
     - `DOCKER_USERNAME`
     - `DOCKER_TOKEN`
     - `RENDER_DEPLOY_HOOK`
