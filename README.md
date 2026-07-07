# FieldLog

Offline-first field data collection platform. Fill out survey forms with GPS and photo
attachments in the field, no signal required. Entries sync automatically the moment a
connection returns.

See `docs/` in the project plan for the full roadmap. This scaffold covers Phase 1:
a working entry form, offline storage, sync status, and an entries log, running as an
installable PWA.

## Structure

```
apps/web/       React + Vite PWA, IndexedDB via Dexie.js
server/         Node.js + Express API, Postgres via pg
packages/shared-types/   Shared TypeScript types between frontend and backend
```

## Getting started

**Frontend**
```
cd apps/web
npm install
npm run dev
```

**Backend**
```
cd server
npm install
cp .env.example .env
npm run dev
```

## Phase 1 scope

- Field survey entry form: site ID, GPS, timestamp, category, condition rating, notes, photo
- Entries save to IndexedDB immediately, no network required
- Background sync pushes pending entries to the API when online
- Entries log shows every submission with live sync status
