# Real Estate Platform

Full-stack property listing platform: a public search for homes to rent or buy, and a landlord panel for managing listings. Next.js on the frontend, NestJS with PostgreSQL on the backend.

**Live demo:** [real-estate.marcingarski.com](https://real-estate.marcingarski.com/)

Demo landlord account: `landlord@realestate.com` / `PasswordLandlord123!`

## Screenshots

![Home page](./frontend/public/screenshots/home.webp)
_Home page with city search_

![Rental listings](./frontend/public/screenshots/rent-list.webp)
_Homes for rent_

![Filters](./frontend/public/screenshots/filters.webp)
_Filters, saved in the URL_

![Listing page](./frontend/public/screenshots/listing.webp)
_Listing page with a question and an application form_

![Saved](./frontend/public/screenshots/saved.webp)
_Saved listings and searches, with email alerts_

![Landlord dashboard](./frontend/public/screenshots/dashboard.webp)
_Landlord dashboard_

![My listings](./frontend/public/screenshots/my-listings.webp)
_Listings of the signed-in landlord_

![Applications](./frontend/public/screenshots/applications.webp)
_Applications waiting for a decision_

![Messages](./frontend/public/screenshots/messages.webp)
_Questions from the listing pages_

![Admin panel](./frontend/public/screenshots/admin-listings.webp)
_Admin panel with a blocked listing_

![AI description form](./frontend/public/screenshots/ai-description.webp)
_Form that generates a listing description_

## Features

- **Property search** with filters for city, price, rooms, area and amenities, kept in the URL so results can be shared
- **Property pages** with a photo gallery, a map and price history
- **Landlord panel**: create, edit and delete listings, change prices, see a summary of your properties and how many people saved, asked about or applied for each
- **AI descriptions**: generate a listing description with Google Gemini
- **Applications**: visitors and tenants apply from the listing page, landlords accept or reject them and end the rental later, tenants follow the status in their dashboard and can withdraw a pending one
- **Questions to the owner**: anyone can ask about a listing, the landlord answers by email and tracks the status of each question
- **Saved listings and searches**: signed-in users keep the listings they like and return to a set of filters with one click. They can turn on emails about newly published listings that match a saved search
- **Photo upload**: JPEG, PNG and WebP up to 4 MB, recognized by content and not by file name
- **Emails**: new applications, decisions, questions, blocked listings, saved search alerts and password reset
- **Moderation**: an admin can block a listing with a reason, and its owner cannot publish it until it is unblocked
- **Change history**: every listing keeps a record of who changed which field
- **Roles**: tenant, landlord and admin, checked on the server for every landlord and admin endpoint

## Tech stack

| Area     | Tools                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------------------ |
| Frontend | Next.js 15 (Pages Router), React 19, TypeScript, Tailwind CSS 4, TanStack Query, React Hook Form, Zod, NextAuth, Leaflet |
| Backend  | NestJS 11, TypeScript, TypeORM, PostgreSQL, Passport JWT, class-validator                                                |
| Tests    | Jest and Supertest (backend), Vitest and React Testing Library (frontend), Playwright (both)                             |
| Tooling  | Docker Compose, GitHub Actions, ESLint, Prettier, Yarn                                                                   |

## Architecture

```mermaid
flowchart LR
  Browser --> Next[Next.js pages]
  Browser -- "JSON, Bearer token" --> API[NestJS API]
  Next -- "server-side rendering of listings" --> API
  API --> DB[(PostgreSQL)]
  API --> Gemini[Google Gemini]
  API --> Photos[Disk or Supabase Storage]
  DB -- "email queue" --> Worker[Email worker] --> SMTP[SMTP server]
```

A request to a landlord or admin endpoint passes the JWT guard, the roles guard and the validation pipe, which drops unknown fields, before it reaches the controller and the service. Tenant and account endpoints need only a valid token, and public ones need none. Services own the business rules and check that the resource belongs to the signed-in user.

The backend is split into modules by domain (`auth`, `users`, `properties`, `applications`, `inquiries`, `saved-searches`, `emails`, `photos`, `llm`, `health`). Inside a module, controllers handle HTTP and DTO validation, services hold the business rules, and entities describe the tables.

```mermaid
erDiagram
  User |o--o{ Property : owns
  User |o--o{ Application : sends
  User ||--o{ SavedProperty : saves
  User ||--o{ SavedSearch : saves
  Property |o--o{ Application : receives
  Property ||--o{ Inquiry : receives
  Property ||--o{ PropertyEvent : records
  User |o--o{ PropertyEvent : causes
  Property ||--o{ SavedProperty : "is saved as"
```

| Entity          | Purpose                                                                     |
| --------------- | --------------------------------------------------------------------------- |
| `User`          | Account with a role: tenant, landlord or admin                              |
| `Property`      | Listing with its owner, location, photos, features, price and price history |
| `PropertyEvent` | Entry in the change history of a listing                                    |
| `SavedProperty` | Listing saved by a user                                                     |
| `SavedSearch`   | Set of filters saved by a user                                              |
| `Application`   | Request to rent or buy, sent by a visitor or a tenant, with a status        |
| `Inquiry`       | Question to the owner of a listing                                          |
| `Email`         | Message waiting in the queue, sent or failed                                |

Decisions worth knowing:

- **Modules are split by audience.** `for-public`, `for-tenant`, `for-landlord` and `for-admin` have their own controllers, services and DTOs, so a public response cannot pick up a private field by accident.
- **Accepting an application runs in a transaction with a lock on the property.** Two applicants cannot be accepted for the same home at the same time. A rented home leaves the search and can be published again after the landlord ends the rental or cancels the sale.
- **Emails go through a queue in PostgreSQL.** An email is added in the same transaction as the change it reports, so it is never sent for a change that was rolled back. The worker locks one row at a time with `SKIP LOCKED`, which lets several instances share the queue, and retries a failed email up to five times with growing delays.
- **External services sit behind small abstract classes.** `EmailSender` logs emails in development and uses SMTP when it is configured, `PhotoStorage` writes to disk or to Supabase Storage. Tests replace both.
- **A new password ends old sessions.** Tokens issued before the change are rejected, with an accuracy of one second.
- **A password reset link works once.** The token is signed with a secret that contains the current password hash, so it stops working after the first use without a table of tokens. The text of an email is cleared once it is sent.
- **Search filters live in the URL.** The page state survives a refresh and can be shared as a link.

## Getting started

### With Docker

```bash
git clone https://github.com/margsoftbf/real-estate.git
cd real-estate
docker compose up -d
```

This starts PostgreSQL, a local mail server, the backend and the frontend. The first start also runs the migrations and adds sample data. To use AI descriptions, set `GEMINI_API_KEY` in your shell before starting.

| Address                      | What                                                |
| ---------------------------- | --------------------------------------------------- |
| http://localhost:3000        | Frontend                                            |
| http://localhost:3001/docs   | API documentation (Swagger)                         |
| http://localhost:3001/health | Health check, answers 503 when the database is down |
| http://localhost:8025        | Emails sent by the application                      |

The sample accounts use the password `Password123!`:

| Email                  | Role     |
| ---------------------- | -------- |
| `landlord@example.com` | landlord |
| `tenant@example.com`   | tenant   |
| `admin@example.com`    | admin    |

### Without Docker

You need Node.js 20+, Yarn 1 and PostgreSQL with an empty database called `real_estate`.

```bash
cd backend
yarn install
cp .env.example .env
yarn start:dev
```

Migrations run on start. To add the sample data and accounts listed above, run `yarn seed` in `backend`. It does nothing when the database already has users. Emails are written to the log unless `SMTP_URL` is set.

In a second terminal:

```bash
cd frontend
yarn install
cp .env.example .env.local
yarn dev
```

## Environment variables

Backend (`backend/.env`):

| Variable                    | Required        | Description                                                                                                         |
| --------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`              | yes             | PostgreSQL connection string. In production the connection uses SSL unless the address ends with `?sslmode=disable` |
| `JWT_SECRET`                | yes             | Secret used to sign access tokens                                                                                   |
| `JWT_EXPIRES_IN`            | yes             | Token lifetime, for example `1d`                                                                                    |
| `NODE_ENV`                  | in production   | `production` turns on SSL for the database, sends real emails only through SMTP and refuses to add sample data      |
| `GEMINI_API_KEY`            | yes             | Google Gemini key, any value works if you do not use AI descriptions                                                |
| `PORT`                      | no              | Defaults to `3001`                                                                                                  |
| `TRUSTED_PROXIES`           | no              | Number of proxies in front of the server, needed for request limits per client address behind nginx                 |
| `FRONTEND_URL`              | no              | Address of the frontend used in links in emails, defaults to `http://localhost:3000`                                |
| `SMTP_URL`                  | no              | SMTP server for emails. Without it emails are logged in development and marked as failed in production              |
| `EMAIL_FROM`                | with `SMTP_URL` | Sender of the emails                                                                                                |
| `SUPABASE_SERVICE_ROLE_KEY` | no              | Turns on Supabase Storage for photos, otherwise they are saved in `backend/uploads`                                 |
| `SUPABASE_URL`              | with the key    | Address of the Supabase project                                                                                     |
| `SUPABASE_BUCKET`           | no              | Public bucket for photos, defaults to `photos`                                                                      |
| `API_URL`                   | no              | Public address of the API used in links to photos saved on disk                                                     |

Frontend (`frontend/.env.local`):

| Variable               | Required | Description                                                                  |
| ---------------------- | -------- | ---------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`  | no       | Backend URL used by the browser, defaults to `http://localhost:3001`         |
| `API_INTERNAL_URL`     | no       | Backend URL used by the Next.js server, needed only when it differs (Docker) |
| `NEXTAUTH_URL`         | yes      | Public URL of the frontend                                                   |
| `NEXTAUTH_SECRET`      | yes      | Secret used to encrypt the session                                           |
| `NEXT_PUBLIC_SITE_URL` | no       | Canonical URL for SEO tags                                                   |

To run the backend on your own server, set `NODE_ENV=production` and use `yarn build` and `yarn start:prod`. On Vercel the disk is read-only and the server sleeps between requests, so photo upload needs Supabase Storage there, and emails and saved search alerts go out only while the server is awake. Request limits are counted in memory, so each instance has its own. A regular server or a container has none of these limits.

## Tests

```bash
cd backend
yarn test
yarn test:e2e

cd ../frontend
yarn test
yarn type-check
yarn test:e2e
```

Backend unit tests need no database. The end-to-end tests start the whole application and need an empty PostgreSQL database in `DATABASE_URL`, because migrations run on start. They refuse to run on a database that is not local:

- `test/app.e2e-spec.ts` follows a listing from publication to an application and removal
- `test/features.e2e-spec.ts` goes from a new listing to an accepted application, and covers questions, saved searches and their alerts, interest counts, moderation, change history, password reset and photo upload
- `test/access.e2e-spec.ts` checks missing tokens, wrong roles, other users' listings and applications, and invalid input

The browser test in `frontend/e2e` signs up a landlord and a tenant and takes a listing from publication to a rented home, on a desktop and on a phone. It needs the running application and a browser installed with `yarn playwright install chromium`. Set `E2E_BASE_URL` when the frontend is not on port 3000.

On pull requests to `main` and `staging`, GitHub Actions run lint, type checks, tests and a build for the part that changed. The browser test runs when the backend or the frontend changes.

## Project structure

```
backend/src/
  modules/        auth, users, properties, applications, inquiries,
                  saved-searches, emails, photos, llm, health
  db/             data source and migrations
  config/         CORS, validation, request limits, logging, Swagger
  exceptions/     error codes and exceptions
frontend/src/
  pages/          Next.js routes
  components/     UI grouped by feature
  hooks/          data fetching and form logic
  lib/            API clients
  validation/     Zod schemas
```

## AI description endpoint

```http
POST /llm/properties/generate-description
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

Only landlords and admins can use this endpoint. When Gemini fails or returns something other than the expected JSON, the API answers with 502.

**Request:**

```json
{
  "propertyType": "apartment",
  "listingType": "rent",
  "rooms": 3,
  "area": 65,
  "location": "Krakow, Old Town",
  "price": 3500,
  "features": "balcony, garage",
  "additionalInfo": "recently renovated"
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "title": "Cozy 3-bedroom apartment in Krakow center",
    "description": "Beautiful 3-bedroom apartment located in the heart of Old Town...",
    "tags": ["center", "renovated", "balcony", "garage"],
    "highlights": [
      "Prime Old Town location",
      "Recently renovated",
      "Balcony and garage included"
    ]
  }
}
```

Get a key at [ai.google.dev](https://ai.google.dev).

## Roadmap

- Replace the public Nominatim server in the city search, because its usage policy does not allow autocomplete
- Confirm the email address after registration
- Remove uploaded photos that no listing uses
- Keep request limits in Redis, so that several instances share them
- Let a landlord and a tenant exchange messages in the application, not only by email
- Search on the map with listings inside the visible area

## License

The source code is available under the [MIT License](./LICENSE).

Photos, the map image, icons, logos and screenshots in `frontend/src/assets` and `frontend/public` are not covered by the MIT License.
