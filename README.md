# S8-Project: Healthcare Accessibility GIS

A MERN and TypeScript application for mapping public healthcare facilities and analyzing healthcare accessibility.

## Project structure

```text
client/   React, TypeScript, and Vite frontend
server/   Node.js, Express, TypeScript, and MongoDB backend
```

## Run locally

Install dependencies in each application directory, then run them in separate terminals.

```powershell
cd client
npm install
npm run dev
```

```powershell
cd server
npm install
npm run dev
```

Configure the backend environment using `server/.env.example` before connecting to MongoDB.
To seed an analyst login as well as the admin account, set distinct `ANALYST_EMAIL` and `ANALYST_PASSWORD` values in `server/.env` before running `npm run seed`.
