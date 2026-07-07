# FieldLog: Master Build Plan v1

A living document. We revise this as decisions get made and reality pushes back on assumptions.

## 1. Vision

FieldLog is a mobile-first, offline-first field data collection platform for engineers and researchers working in low-connectivity environments. It replaces paper forms and clunky enterprise tools (KoboToolbox, ODK, Survey123) with something fast, beautiful, and built for the reality of Nigerian field conditions.

Core promise: the app works with zero internet connectivity, and syncs automatically the moment a connection returns, without the user thinking about it.

## 2. Ideal end state (what "done" looks like across all phases)

- Any team can build a custom field form in minutes using a drag-and-drop builder.
- Field engineers fill out forms offline, attach GPS and photos, and submit without ever worrying about signal.
- Supervisors see submissions on a live map the moment they sync, with alerts for critical entries.
- Admins export clean CSVs or generate branded PDF field reports in one click.
- The product has a free tier generous enough to gain real users, and a paid tier that a small Nigerian engineering firm can actually afford.

## 3. Data model (draft v1)

These are the core entities. This will get refined once we start writing schema code, but it is the skeleton to build against.

**User**
id, name, email, role (field_engineer, supervisor, admin), team_id, auth_provider

**Team**
id, name, plan_tier, created_at

**FormTemplate**
id, team_id, name, version, fields (JSON schema), created_by, published_at

**FormField** (part of the FormTemplate schema, not a separate table)
id, type (text, number, date, gps, photo, dropdown, multi_select, signature, calculated, barcode, drawing), label, required, validation_rules, options (for dropdowns)

**Entry**
id, form_template_id, form_template_version, submitted_by, team_id, gps_lat, gps_lng, timestamp, status (severity: normal, warning, critical), field_values (JSON), sync_status (pending, synced, failed), device_id

**Attachment**
id, entry_id, type (photo, signature, drawing), storage_key, local_blob_id, sync_status

**SyncQueue** (local, IndexedDB only, never touches the backend directly)
id, entry_id, action (create, update), payload, retry_count, last_attempt

## 4. Tech stack (finalized for v1)

| Layer | Choice | Why |
|---|---|---|
| Frontend | React + Vite, PWA | Installs without an app store, single codebase |
| Local storage | IndexedDB via Dexie.js | Offline-first, structured queries on-device |
| Maps | Leaflet.js + OpenStreetMap | Free, no API key friction |
| Backend | Node.js REST API | Familiar, deploys anywhere |
| Hosting | Railway or Render | Simple deploys, generous free tier for MVP |
| Database | PostgreSQL on Supabase | Managed, includes auth out of the box |
| File storage | Cloudflare R2 | S3-compatible, far cheaper egress than AWS |
| Auth | Supabase Auth (email + Google OAuth) | Fast to wire up, handles the hard parts |
| Mobile wrapper (phase 5) | Capacitor | Play Store and App Store listing without a rewrite |

## 5. Phased roadmap

**Phase 1: Core MVP (launchable)** in progress
- [x] Fixed field entry form (site ID, category, condition rating, notes, photo)
- [x] GPS auto-tagging, photo attachment
- [x] Offline storage with Dexie.js, background sync when connection returns
- [x] Submissions log (view past entries, sync status per entry)
- [x] Photos persisted as Blobs in a dedicated Dexie table, not throwaway object URLs
- [x] Photo upload to Cloudflare R2 via presigned URLs, uploaded straight from the device
- [x] Auth (Supabase, email and password for now, Google OAuth still to add)
- [x] A way to view an uploaded photo back in the app (local Blob first, signed R2 URL as fallback; the fallback path is wired but not yet exercised since Phase 2 to 3 will be what actually pulls entries from other devices)
- Deliverable: the demo you already saw, made real, with a live backend

**Phase 2: Team and form builder**
- Drag-and-drop form builder (twelve field types)
- Form template library and versioning
- Team workspace, role-based access (field engineer, supervisor, admin)
- This is the version that becomes marketable to a small team

**Phase 3: Admin visibility**
- Live map dashboard (Leaflet, pins colored by entry status)
- Summary table of recent entries across the team
- Alert flags for warning/critical entries

**Phase 4: Export and enterprise**
- CSV export
- Branded PDF field reports (logo, GPS, photo thumbnails, summary table)
- API access for enterprise integrations (SCADA, asset management systems)

**Phase 5: Native mobile**
- Capacitor wrapper for Play Store and App Store
- Push notifications for sync status
- True background sync via the Background Sync web API

## 6. Monetization (draft, to refine once we have real users)

| Tier | Price | Includes |
|---|---|---|
| Free | $0 | 1 team member, 5 templates, 100 submissions/month |
| Pro | Per-seat/month | Unlimited submissions and templates, map dashboard, PDF export, priority sync |
| Enterprise | Custom | API access, custom branding, SSO, data residency, dedicated onboarding |
| Nigeria SME tier | Naira-priced | Pro-tier features at local pricing, removes currency friction |

## 7. Repo structure (proposed)

```
fieldlog/
  apps/
    web/              # React + Vite PWA (frontend)
  server/
    src/
      routes/
      models/
      db/
    package.json
  packages/
    shared-types/     # shared TS types between frontend and backend
  docs/
    data-model.md
    api-spec.md
README.md
```

## 8. Portfolio angle

This project sits at the intersection of field engineering and software, which almost nobody else's portfolio has. The offline-first architecture is a real, legible engineering challenge (state management, conflict resolution, sync queues) that goes beyond a standard CRUD app, and it connects directly to your AOS Orwell field experience. That story does more work in an interview than a feature list.

## 9. Decisions made so far

- Phase 1 demo anchors on a broad field survey use case (site ID, category, condition rating), not oil well inspection specifically, for wider portfolio appeal.
- Backend was built alongside the frontend from the start rather than shipping local-only first, since the offline sync story is the whole point and needed something real to sync against.
- Repo lives under Tosa-omokhoa on GitHub, structured as apps/web, server, packages/shared-types.
- Photos are stored locally as Blobs in a dedicated Dexie table (not object URL strings), then uploaded to Cloudflare R2 straight from the device using presigned PUT URLs. The backend only ever sees the R2 key, never the image bytes.

## 10. Open questions still to resolve

- Supabase project needs to actually exist with Row Level Security policies on the entries table (right now the API trusts requireAuth alone, since Postgres access goes through the server's own pg connection rather than Supabase's client, so RLS isn't in the loop yet, worth deciding if it should be).
- Google OAuth on top of email and password, once the Supabase project is set up.
- Domain and deployment target for the PWA (Vercel, same as LucidGlass and ChordLab).
