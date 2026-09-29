<p align="center">
  <img src="https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExb2pueHIzaW56aDZwZHBqbDFxamVnMW9xOXVnZWtvNmhxbHMyNW5zYSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/h4T7ZXKvTyVksNC7Nr/giphy.gif" width="600" alt="Sports car banner"/>
</p>

# Supercoderosos — Backend

## The Project

Car and motorcycle enthusiasts don't have a centralized place to find vehicle information, connect with people who share their passion, or buy and sell parts to modify their ride. Today they have to jump between Marketplace apps, Facebook, and Instagram to do things that should live in one single platform.

This project solves that: a space where vehicle owners can document their build's evolution, share it with a community that actually gets it, and find the parts they need — all in one place.

The platform revolves around four core elements: the **vehicle**, its **build** (modifications), the **community** following that evolution, and the **shop** where parts are found.

This repository contains the **backend** of the platform, built with NestJS and TypeORM.
. 

## Core Features

- **Garage** — users manage their vehicles (cars and motorcycles), with full specs and photo galleries.
- **Build** — modification history per vehicle, organized by category and date, with status tracking (installed / planned).
- **Community** — posts, comments, likes, and questions tied to specific vehicles.
- **Groups** — themed communities (by brand, city, or vehicle type).
- **Shop** — marketplace with compatibility checks against the user's own garage.
- **Dream Garage** — wishlist for users who don't own a vehicle yet.
- **Chat** — direct messaging, with the ability to share vehicles, posts, or products.

## Tech Stack

- **Framework:** NestJS (Node.js + TypeScript)
- **ORM:** TypeORM
- **Database:** PostgreSQL
- **Local infra:** Docker Compose

## Getting Started

```bash
git clone https://github.com/Desarrollo-de-Entornos-Digitales/supercoderosos-backend.git
cd supercoderosos-backend
npm install
cp .env.example .env
docker compose up -d
npm run start:dev
```

API available at `http://localhost:3000`.

## Project Structure

