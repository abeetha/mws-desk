# MWS Desk

MWS Desk is a multi-tenant help desk for teams that manage support tickets. Users can open tickets, review their activity history, assign work, and update priority and status. The web app also provides a dashboard and tenant user management.

## Architecture

| Path | Responsibility |
| --- | --- |
| `mws-frontend/` | React 19 and TypeScript client served by Vite during development |
| `mws-api/` | Java 21 and Spring Boot REST API with Spring Security, JWT authentication, and Spring Data JPA |
| `docker-compose.yml` | Local PostgreSQL service with persistent storage |

The browser calls the API at `http://localhost:8082/api/v1`. The API enforces tenant access and ticket workflow rules. Flyway applies database migrations at startup.

## Local development

Use JDK 21, Docker Compose, and Node.js 22.12+ with npm. Run the following PowerShell commands from the repository root.

### 1. Configure the database

```powershell
Copy-Item .env.example .env
```

Skip the copy if you already have a local `.env`. Set `MWS_DB_PASSWORD` and generate a separate random `MWS_JWT_SECRET` of at least 32 bytes. For demo data, enable `MWS_SEED_ENABLED` and set a unique `MWS_DEV_DEMO_PASSWORD`. Keep these values out of version control.

```powershell
docker compose up -d
docker compose ps
```

Wait for PostgreSQL to become healthy. With an existing volume, the configured password must match the database role.

### 2. Start the API

```powershell
cd mws-api
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

The development profile loads the root `.env` file.

### 3. Start the web app

In another terminal at the repository root, run

```powershell
cd mws-frontend
npm ci
npm run dev
```

Open [MWS Desk](http://localhost:5175). To use a different API endpoint, set `VITE_API_BASE_URL` in `mws-frontend/.env.local`. Only use public configuration in the client.
