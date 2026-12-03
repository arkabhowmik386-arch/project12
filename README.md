# AgriTrace Odisha

Pesticide Use Audit, Pre-Harvest Interval (PHI) Tracker, Residue Traceability, and Export Compliance Platform for export-oriented horticultural producers in Odisha.

---

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **3D Scene**: Three.js
- **Geospatial Mapping**: Leaflet + OpenStreetMap / Esri Satellite
- **QR Passports**: `qrcode`
- **Backend / Database / Auth**: Supabase (PostgreSQL + Row Level Security)
- **Live Weather**: Open-Meteo Forecast API (no client secret key required)

---

## Local Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Fill in your Supabase project values in `.env`:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_OPEN_METEO_BASE_URL=https://api.open-meteo.com/v1/forecast
```

> **Security Warning:**
> Never commit `.env` to GitHub, and **never** put `SUPABASE_SERVICE_ROLE_KEY` inside any `VITE_*` variable or Netlify client-side build environment. Only the public `VITE_SUPABASE_ANON_KEY` protected by Row Level Security (RLS) should be exposed to the browser.

### 3. Run Supabase SQL Schema & RLS Setup

1. Open your Supabase project dashboard -> **SQL Editor**.
2. Paste and run the complete contents of [`supabase/schema.sql`](supabase/schema.sql).
3. Verify tables were created under **Table Editor**:
   - `profiles`
   - `farms`
   - `pesticide_labels`
   - `crop_batches`
   - `spray_records`
   - `spray_audit_history`
   - `lab_reports`
   - `export_consignments`
   - `consignment_batches`
   - `weather_preferences`
4. Verify **Authentication -> Providers -> Email** is enabled so farmers, agricultural officers, laboratories, and exporters can sign in cleanly under RLS.
5. Verify the database function `get_public_crop_passport(p_lookup text)` is executable by `anon` and `authenticated` roles for public QR passport scanning without exposing private farmer phone numbers or PII.

### 4. Start Development Server

```bash
npm run dev
```

Open `http://localhost:5173/`.

### 5. Production Build Check

```bash
npm run build
```

---

## Netlify Deployment Notes

1. Connect your repository to Netlify with build command `npm run build` and publish directory `dist`.
2. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_OPEN_METEO_BASE_URL` in **Netlify Site Settings -> Environment variables**.
3. Do not store any private admin/service-role keys in frontend environment variables.
