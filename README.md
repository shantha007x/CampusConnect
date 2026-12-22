# CampusConnect

Version 3.0

React and Vite campus program portal with a Worker API and D1 storage.

## Build and test

Use Node.js 24 and npm.

```sh
npm ci
npm run build
npm test
node check.mjs
```

Build before running the Worker integration tests. They use an in-memory SQLite database.

## Hosting

The hosted app uses ChatGPT Sites authentication headers, the DB binding and Drizzle migrations. The site manifest identifies the original project. Use your own hosting configuration and owner identity for a separate deployment. Only trusted hosting infrastructure should supply identity headers.

For frontend development, npm run dev proxies /api to port 5000. Vite alone does not run the API. GitHub Pages cannot run the Worker or D1 database. This repository contains no production database export.
