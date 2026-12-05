<p align="center">
  <img src="docs/readme/speek-banner.png" alt="Speek" width="100%"/>
</p>

<h1 align="center">Speek API</h1>

<p align="center">
  <a href="https://backend-speek-262-production-48e6f1bb.up.railway.app/docs"><b>API docs</b></a> ·
  <a href="https://frontend-speek-262.vercel.app"><b>Live demo</b></a> ·
  <a href="https://github.com/daniels1930/speek-frontend"><b>Frontend</b></a>
</p>

> Your ride · Your people · Your parts

---

## Overview

Car and motorcycle lovers don't have one place to find vehicle info, connect with people who share their passion or buy parts to modify their ride. Today they jump between Marketplace, Facebook and Instagram to do things that should live in a single platform.

**Speek** brings it together: owners document how their build evolves, share it with a community that actually gets it, and find the parts they need, all in one place.

This repo is the **backend**: the API behind every screen of the [frontend](https://github.com/daniels1930/speek-frontend).

## What it handles

| | |
|---|---|
| **Accounts** | Sign up, login with JWT, password recovery by email, profile, privacy and notification settings |
| **Garage** | Cars and motorcycles with specs, main photo, gallery and a main vehicle |
| **Build** | Every modification by category and date, installed or planned, with before and after photos and parts from the shop |
| **Community** | Posts with photos and videos, likes, comments with replies, saved posts, groups and followers |
| **Q&A** | Questions about a vehicle, answers with the OWNER tag and likes |
| **Discover** | Search for vehicles, users and brands, filters, featured vehicles and popular builds |
| **Shop** | Products, categories, cart and orders |
| **Admin** | Users, suspensions, roles and permissions |

## Architecture

```mermaid
flowchart LR
    F[Next.js frontend<br/>Vercel] -->|REST + JWT| A
    subgraph A[NestJS API · Railway]
        direction TB
        AU[Auth & users]
        V[Garage & build]
        C[Community & Q&A]
        S[Shop]
    end
    A --> D[(PostgreSQL)]
    A --> M[Brevo<br/>email]
```

Every request goes through JWT authentication and a permission check by role (`user` or `admin`). Only the owner can edit or delete what's theirs.

## Built with

NestJS · TypeScript · TypeORM · PostgreSQL · Passport JWT · Swagger · Docker · Railway · Jest · Postman

## Try the API

All the endpoints are documented in **[Swagger](https://backend-speek-262-production-48e6f1bb.up.railway.app/docs)**, where you can call them from the browser.

The [`postman/`](postman/README.md) folder has a collection that covers every route of the API with automatic tests.

<details>
<summary><b>Run it locally</b></summary>

<br/>

You need Node.js 20+ and Docker Desktop.

```bash
git clone https://github.com/daniels1930/speek-backend.git
cd speek-backend
npm install
cp .env.example .env
```

In `.env`, set your own `JWT_SECRET` (any long, hard to guess text). Then start the database and the API:

```bash
docker compose up -d
npm run start:dev
```

The first time it starts, TypeORM creates the tables. Once you see `Backend corriendo en http://localhost:3000`, load the demo data from another terminal:

```bash
docker compose exec -T db psql -U postgres -d supercoderosos_db < db/scripts/inserts.sql
docker compose exec -T db psql -U postgres -d supercoderosos_db < db/scripts/garage-demo.sql
docker compose exec -T db psql -U postgres -d supercoderosos_db < db/scripts/community-demo.sql
docker compose exec -T db psql -U postgres -d supercoderosos_db < db/scripts/shop-demo.sql
```

`inserts.sql` runs only once (running it again duplicates the data). The other three can run as many times as you want.

The API runs at `http://localhost:3000` and its docs at `http://localhost:3000/docs`.

| Command | What it does |
|---|---|
| `npm run start:dev` | Starts the API and reloads on every change |
| `npm run build` | Compiles to `dist/` |
| `npm run lint` | Checks the code with oxlint |
| `npm test` | Runs the unit tests |
| `docker build -t speek-backend .` | Builds the production image |

</details>

## Team

Made by Supercoderosos as a university project: Daniels, Paula, Diana and Sofía.

<p align="center">
  <img src="docs/readme/speek-closing.png" alt="Speek" width="100%"/>
</p>
