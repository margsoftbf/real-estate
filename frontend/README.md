# Frontend

Next.js application for the real estate platform. Setup and environment variables are described in the [main README](../README.md).

## Scripts

| Command              | Description                  |
| -------------------- | ---------------------------- |
| `yarn dev`           | Start the development server |
| `yarn build`         | Production build             |
| `yarn start`         | Serve the production build   |
| `yarn lint`          | Run ESLint                   |
| `yarn type-check`    | Run TypeScript               |
| `yarn format`        | Format with Prettier         |
| `yarn test`          | Run tests                    |
| `yarn test:coverage` | Run tests with coverage      |
| `yarn test:e2e`      | Run the browser test         |

## Structure

```
src/
  assets/       images and SVG icons
  components/   UI grouped by feature
  config/       menu, API URL and property options
  hooks/        data fetching and form logic
  lib/          API clients and filter mapping
  pages/        routes
  validation/   Zod schemas
```
