# Backend

NestJS API for the real estate platform. Setup and environment variables are described in the [main README](../README.md).

## Scripts

| Command                                          | Description                              |
| ------------------------------------------------ | ---------------------------------------- |
| `yarn start:dev`                                 | Start in watch mode                      |
| `yarn seed`                                      | Add sample data to an empty database     |
| `yarn build`                                     | Build to `dist`                          |
| `yarn start:prod`                                | Start the build                          |
| `yarn lint`                                      | Run ESLint and fix issues                |
| `yarn test`                                      | Unit tests                               |
| `yarn test:e2e`                                  | HTTP tests, needs PostgreSQL             |
| `yarn migration:generate src/db/migrations/Name` | Generate a migration from entity changes |
| `yarn migration:run`                             | Run pending migrations                   |
| `yarn migration:revert`                          | Revert the last migration                |

`src/local.ts` starts a regular HTTP server. `src/main.ts` exports a handler for Vercel.

## Access rules

| Path                                                             | Who                                        |
| ---------------------------------------------------------------- | ------------------------------------------ |
| `/properties`, `/applications`, `/inquiries`, `/auth`, `/health` | everyone                                   |
| `/users/userinfo`, `/auth/change-password`, `/tenant/*`          | signed-in users, limited to their own data |
| `/landlord/*`                                                    | landlords and admins, own listings only    |
| `/llm/*`                                                         | landlords and admins                       |
| `/admin/*`                                                       | admins                                     |

Registration accepts only the `landlord` and `tenant` roles. An admin has to be set directly in the database, or comes with the sample data.

Sign-in, registration, password reset, applications, questions and AI descriptions accept 10 requests per minute from one address, photo upload 60. One account gets at most three password reset emails an hour. Sign-in counts each email separately, because the frontend server signs all users in.
