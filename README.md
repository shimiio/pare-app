<p align="center">
  <img src="docs/pear.gif" width="96" alt="A pixel pear losing its peel">
</p>

<h1 align="center">Pare</h1>

<p align="center"><em>You probably pay for more than you think.</em></p>

A subscription manager I built to track what I'm actually spending on recurring services — clean architecture on the backend, background jobs, and a security audit before launch.

**Try it yourself: [pare.kasian.dev](https://pare.kasian.dev)** — the demo is free, needs no sign-up and comes with sample data.

![Dashboard with the next payment, monthly spending and biggest costs](docs/dashboard.png)

---

## What it does

- Track subscriptions across billing cycles: monthly, yearly, weekly and every 28 days
- Multi-currency support with live exchange rates (proxied through the backend); each price stays in its own currency, totals are shown in yours
- Email reminders before a renewal: as many days ahead and at the hour you choose, in your own time zone
- Dashboard: what you spend a month, the next payment, what comes after it, and the biggest costs
- Analytics: where the money goes, the split by billing cycle, the next 30 days, and how much you've paid so far
- A demo without signing up: a private account with sample data, deleted after 24 hours

---

## Design

Built around a pixel pear I drew in Aseprite: it loses its peel while pages load, and stands in for the zero on the 404 page. *Pare* sounds like *pear*, and to pare is to cut the peel off a fruit — or to cut spending down. The palette comes from the sprite (pear greens, peel cream, the stem's amber), the background is a dithered pixel canvas, and every subscription has a "peel" bar showing how far its billing cycle has gone. The charts are pixel grids built from plain elements, with no chart library.

---

## Stack

**Backend** — ASP.NET Core 10, Clean Architecture (`Domain` / `Application` / `Infrastructure` / `API`), CQRS with MediatR, FluentValidation, EF Core + PostgreSQL 18, Hangfire for background jobs, Serilog, Resend for transactional email

**Frontend** — React 19 + Vite + TypeScript, Tailwind CSS v4, TanStack Query v5, Zustand, React Router v7, self-hosted fonts via Fontsource

**Infra** — Docker Compose (base / override / prod), Caddy as a reverse proxy with automatic TLS, GitHub Actions CI and deploy, Hetzner VPS

---

## Architecture

```
Pare.Domain          → Entities, enums, core logic
Pare.Application     → CQRS handlers, validators, interfaces, services
Pare.Infrastructure  → EF Core, repositories, JWT, BCrypt, email, jobs
Pare.API             → Controllers, middleware, DI wiring
```

Dependencies point inward: the domain knows nothing about EF Core, the application layer nothing about ASP.NET. `Application` defines the interfaces, `Infrastructure` implements them.

Every feature is a MediatR command or query with a co-located validator. DTOs are mapped manually (no AutoMapper).

---

## Auth

JWT access tokens (15 min) + rotating refresh tokens in `httpOnly`, `Secure`, `SameSite=Strict` cookies. Refresh tokens are SHA-256 hashed before storage, so a database leak can't be replayed as a session. The frontend queues concurrent 401s so only one refresh request is sent.

---

## Running locally

**Prerequisites:** Docker, .NET 10 SDK (for local dev without Docker)

```bash
git clone https://github.com/shimiio/pare-app
cd pare-app

cp .env.example .env
# fill in the values
```

```bash
# Start everything (DB, migrator, API, frontend, Caddy)
docker compose -f docker-compose.yml -f docker-compose.override.yml up --build
```

The override file runs Caddy locally, swaps Resend for Mailpit (local SMTP) and exposes the DB port. Email UI is at `http://localhost:8025`.

For local backend dev without Docker, fill in `backend/src/Pare.API/appsettings.Development.json` and run:

```bash
cd backend && dotnet run --project src/Pare.API
cd frontend && pnpm install && pnpm dev
```

**Environment variables** — see `.env.example` and `secrets.example.json` for what's needed.

---

## Tests

```bash
# Backend
dotnet test backend/

# Frontend
cd frontend && pnpm test:run
```

Backend: xUnit + Moq + FluentAssertions — unit tests for domain logic (billing date calculation, including month ends and leap years), validators, service behavior, and the email templates. Integration tests run the real API against PostgreSQL in Docker (Testcontainers, so Docker has to be running): sign-up and login, sessions ending on logout and password change, and users not reaching each other's subscriptions.

Frontend: Vitest — utility functions (calendar-day dates, payment schedules, currency conversion and formatting, error extraction) and the shared loading/error components.

---

## Security

Before going live I ran a structured pen test covering the OWASP Top 10 (2025) — OWASP ZAP plus manual testing from Kali Linux. 13 findings, 10 fixed before deployment.

- Refresh tokens stored as plain text → SHA-256 hashed
- No rate limiting on auth endpoints → brute-forced a weak test password with `rockyou.txt` in under a minute
- Exchange rate API key in the Vite bundle → moved server-side with a 12h cache
- Missing security headers → added via Caddy config

A later code review found 5 more, including a registration race that allowed duplicate accounts. Full writeup in [`SECURITY_AUDIT.md`](./SECURITY_AUDIT.md).

---

## Deployment

Hetzner VPS. A push to `main` deploys through GitHub Actions. Caddy runs on the VPS outside this project: it handles TLS and reaches the API and frontend over an external `edge` Docker network. Three-Compose-file setup:

```bash
docker compose \
  -f docker-compose.yml \
  -f docker-compose.prod.yml \
  up -d --build
```

Migrations run in a dedicated `migrator` container that exits before the API starts, so the schema is never half-applied while requests are served.

---

## What I'd do differently / what's next

- Password reset
- PaymentHistory — planned as the first post-launch migration, to get real experience with live schema changes
- Race condition on the subscription limit: concurrent requests can exceed 50. Needs a DB-level constraint or pessimistic locking; accepted risk for now

---

Built by [Pavlo](https://github.com/shimiio)
