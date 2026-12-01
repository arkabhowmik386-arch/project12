-- =============================================================================
-- AgriTrace Odisha — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Pesticide Use Audit, PHI Tracker, Residue Traceability & QR Crop Passports
-- =============================================================================
-- Run this entire script inside the Supabase SQL Editor (Project -> SQL Editor).

-- Extensions
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. USER PROFILES (Linked to Supabase Auth users)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  farmer_code text unique,
  full_name text not null,
  phone text,
  village text,
  district text default 'Kandhamal',
  role text not null default 'farmer'
    check (role in ('farmer', 'officer', 'laboratory', 'exporter')),
  preferred_language text not null default 'en'
    check (preferred_language in ('en', 'or')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Automatically create a profile row whenever a user signs up via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, village, district, role, farmer_code)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'phone',
    new.raw_user_meta_data->>'village',
    coalesce(new.raw_user_meta_data->>'district', 'Kandhamal'),
    coalesce(new.raw_user_meta_data->>'role', 'farmer'),
    coalesce(
      new.raw_user_meta_data->>'farmer_code',
      'KRO-' || upper(substr(replace(new.id::text, '-', ''), 1, 7))
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper function to check current authenticated role without RLS recursion
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'farmer');
$$;

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. FARMS & GEOSPATIAL BOUNDARIES
-- -----------------------------------------------------------------------------
create table if not exists public.farms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  farm_code text unique not null,
  name text not null,
  farmer_name text not null,
  farmer_phone text,
  village text not null,
  district text not null,
  khata_number text,
  area_ha numeric(10, 4) not null check (area_ha >= 0),
  primary_crop text not null,
  gi_certified boolean not null default false,
  gi_code text,
  krushak_odisha_id text,
  boundary_geojson jsonb not null,
  centroid_lat double precision not null,
  centroid_lng double precision not null,
  buffer_integrity text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_farms_owner_id on public.farms(owner_id);
create index if not exists idx_farms_district on public.farms(district);

drop trigger if exists trg_farms_updated_at on public.farms;
create trigger trg_farms_updated_at
  before update on public.farms
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. VERIFIED PESTICIDE LABEL & PHI REFERENCE DATASET
--    NOTE: Do NOT insert unverified / invented PHI numbers.
--    Authorized officers or laboratory chemists enter verified CIB&RC labels,
--    otherwise spray records remain explicitly marked "Needs Verification".
-- -----------------------------------------------------------------------------
create table if not exists public.pesticide_labels (
  id uuid primary key default gen_random_uuid(),
  product_name text not null,
  active_ingredient text not null,
  target_crop text not null,
  phi_days integer check (phi_days is null or phi_days >= 0),
  verification_status text not null default 'needs_verification'
    check (verification_status in ('verified_label', 'needs_verification')),
  label_source text, -- e.g., CIB&RC label citation / registration code
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_name, active_ingredient, target_crop)
);

drop trigger if exists trg_pesticide_labels_updated_at on public.pesticide_labels;
create trigger trg_pesticide_labels_updated_at
  before update on public.pesticide_labels
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. CROP BATCHES & PUBLIC PASSPORT IDENTIFIERS
-- -----------------------------------------------------------------------------
create table if not exists public.crop_batches (
  id uuid primary key default gen_random_uuid(),
  batch_code text unique not null, -- e.g., AT-OD-2026-001
  public_passport_id text unique not null default ('pub_' || encode(gen_random_bytes(8), 'hex')),
  farm_id uuid not null references public.farms(id) on delete cascade,
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  crop_name text not null,
  variety text not null,
  planting_date date not null,
  harvest_date date not null,
  quantity_tons numeric(10, 3) not null check (quantity_tons > 0),
  processing_facility text,
  port_of_export text,
  curcumin_percentage numeric(5, 2),
  grade text not null default 'Export AAA',
  status text not null default 'Cultivating'
    check (status in ('Cultivating', 'PHI_Lockout', 'Tested_Compliant', 'Passport_Issued', 'In_Consignment', 'Export_Cleared')),
  is_public_approved boolean not null default true,
  token_hash text not null default ('0x' || upper(encode(gen_random_bytes(12), 'hex'))),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_crop_batches_farmer_id on public.crop_batches(farmer_id);
create index if not exists idx_crop_batches_farm_id on public.crop_batches(farm_id);
create index if not exists idx_crop_batches_public_id on public.crop_batches(public_passport_id);

drop trigger if exists trg_crop_batches_updated_at on public.crop_batches;
create trigger trg_crop_batches_updated_at
  before update on public.crop_batches
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. PESTICIDE SPRAY RECORDS
-- -----------------------------------------------------------------------------
create table if not exists public.spray_records (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  farm_id uuid not null references public.farms(id) on delete cascade,
  batch_id uuid references public.crop_batches(id) on delete set null,
  pesticide_label_id uuid references public.pesticide_labels(id) on delete set null,
  crop_name text not null,
  field_name text not null,
  pesticide_name text not null,
  active_ingredient text not null,
  quantity_amount numeric(10, 3) not null check (quantity_amount > 0),
  quantity_unit text not null default 'Liters',
  dosage text not null,
  application_method text not null default 'Foliar Knapsack Spray',
  target_pest text,
  spray_at timestamptz not null,
  expected_harvest_date date not null,
  phi_days integer check (phi_days is null or phi_days >= 0),
  earliest_harvest_date date,
  phi_status text not null default 'Needs Verification'
    check (phi_status in ('Waiting Period', 'Harvest Date Reached', 'Needs Verification')),
  notes text,
  revision_number integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_spray_records_farmer_id on public.spray_records(farmer_id);
create index if not exists idx_spray_records_batch_id on public.spray_records(batch_id);
create index if not exists idx_spray_records_spray_at on public.spray_records(spray_at desc);

drop trigger if exists trg_spray_records_updated_at on public.spray_records;
create trigger trg_spray_records_updated_at
  before update on public.spray_records
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. IMMUTABLE SPRAY AUDIT HISTORY (Preserves original record when edited)
-- -----------------------------------------------------------------------------
create table if not exists public.spray_audit_history (
  id uuid primary key default gen_random_uuid(),
  spray_record_id uuid not null references public.spray_records(id) on delete cascade,
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  action text not null check (action in ('INSERT', 'UPDATE')),
  revision_number integer not null,
  previous_snapshot jsonb not null,
  changed_by uuid references public.profiles(id) on delete set null,
  changed_at timestamptz not null default now()
);

create index if not exists idx_spray_audit_record_id on public.spray_audit_history(spray_record_id);

-- Trigger: Automatically preserve prior record state before any UPDATE on spray_records
create or replace function public.fn_preserve_spray_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.spray_audit_history (
    spray_record_id,
    farmer_id,
    action,
    revision_number,
    previous_snapshot,
    changed_by
  ) values (
    old.id,
    old.farmer_id,
    'UPDATE',
    old.revision_number,
    to_jsonb(old),
    coalesce(auth.uid(), old.farmer_id)
  );

  new.revision_number = old.revision_number + 1;
  return new;
end;
$$;

drop trigger if exists trg_spray_records_audit on public.spray_records;
create trigger trg_spray_records_audit
  before update on public.spray_records
  for each row execute function public.fn_preserve_spray_audit();

-- -----------------------------------------------------------------------------
-- 7. LABORATORY RESIDUE REPORTS
-- -----------------------------------------------------------------------------
create table if not exists public.lab_reports (
  id uuid primary key default gen_random_uuid(),
  sample_id text unique not null,
  batch_id uuid not null references public.crop_batches(id) on delete cascade,
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  laboratory_name text not null,
  tested_by uuid references public.profiles(id) on delete set null,
  analyst_name text not null,
  instrument text not null,
  target_country text not null,
  test_date date not null,
  analytes jsonb not null default '[]'::jsonb,
  curcumin_percentage numeric(5, 2),
  overall_status text not null default 'pending'
    check (overall_status in ('compliant', 'near_limit', 'exceeds_limit', 'pending')),
  report_file_name text,
  report_file_url text,
  certificate_hash text not null default ('0x' || upper(encode(gen_random_bytes(16), 'hex'))),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_lab_reports_batch_id on public.lab_reports(batch_id);

drop trigger if exists trg_lab_reports_updated_at on public.lab_reports;
create trigger trg_lab_reports_updated_at
  before update on public.lab_reports
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 8. EXPORT CONSIGNMENTS & BATCH MAPPING
-- -----------------------------------------------------------------------------
create table if not exists public.export_consignments (
  id uuid primary key default gen_random_uuid(),
  consignment_number text unique not null,
  exporter_id uuid not null references public.profiles(id) on delete cascade,
  exporter_name text not null,
  destination_country text not null,
  destination_port text not null,
  total_volume_tons numeric(10, 3) not null check (total_volume_tons > 0),
  shipping_line text,
  vessel_name text,
  container_id text,
  reefer_temp_c numeric(5, 2),
  status text not null default 'Pending_Verification'
    check (status in ('Draft', 'Pending_Verification', 'Ready_For_Export', 'At_Risk', 'In_Transit', 'Customs_Cleared')),
  departure_date date,
  eta_destination date,
  phytosanitary_cert_id text not null,
  bill_of_lading text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_export_consignments_updated_at on public.export_consignments;
create trigger trg_export_consignments_updated_at
  before update on public.export_consignments
  for each row execute function public.set_updated_at();

create table if not exists public.consignment_batches (
  consignment_id uuid not null references public.export_consignments(id) on delete cascade,
  batch_id uuid not null references public.crop_batches(id) on delete cascade,
  primary key (consignment_id, batch_id)
);

-- -----------------------------------------------------------------------------
-- 9. WEATHER PREFERENCES
-- -----------------------------------------------------------------------------
create table if not exists public.weather_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references public.profiles(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete set null,
  district text not null default 'Kandhamal',
  latitude double precision not null default 20.1431,
  longitude double precision not null default 84.1483,
  use_gps boolean not null default false,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'or')),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_weather_preferences_updated_at on public.weather_preferences;
create trigger trg_weather_preferences_updated_at
  before update on public.weather_preferences
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 10. ENABLE ROW LEVEL SECURITY (RLS) ON ALL TABLES
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.farms enable row level security;
alter table public.pesticide_labels enable row level security;
alter table public.crop_batches enable row level security;
alter table public.spray_records enable row level security;
alter table public.spray_audit_history enable row level security;
alter table public.lab_reports enable row level security;
alter table public.export_consignments enable row level security;
alter table public.consignment_batches enable row level security;
alter table public.weather_preferences enable row level security;

-- PROFILES POLICIES
drop policy if exists "Users read own profile or staff read" on public.profiles;
create policy "Users read own profile or staff read"
  on public.profiles for select
  using (auth.uid() = id or public.current_user_role() in ('officer', 'laboratory'));

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- FARMS POLICIES (Farmers manage only their own farms; officers/labs/exporters can read)
drop policy if exists "Farms select policy" on public.farms;
create policy "Farms select policy"
  on public.farms for select
  using (auth.uid() = owner_id or public.current_user_role() in ('officer', 'laboratory', 'exporter'));

drop policy if exists "Farmers insert own farms" on public.farms;
create policy "Farmers insert own farms"
  on public.farms for insert
  with check (auth.uid() = owner_id);

drop policy if exists "Farmers update own farms" on public.farms;
create policy "Farmers update own farms"
  on public.farms for update
  using (auth.uid() = owner_id or public.current_user_role() = 'officer')
  with check (auth.uid() = owner_id or public.current_user_role() = 'officer');

drop policy if exists "Farmers delete own farms" on public.farms;
create policy "Farmers delete own farms"
  on public.farms for delete
  using (auth.uid() = owner_id);

-- PESTICIDE LABELS POLICIES (Everyone authenticated can read; only officer/lab can insert/verify)
drop policy if exists "Authenticated read verified labels" on public.pesticide_labels;
create policy "Authenticated read verified labels"
  on public.pesticide_labels for select
  using (auth.role() = 'authenticated');

drop policy if exists "Authorized officer or lab manages labels" on public.pesticide_labels;
create policy "Authorized officer or lab manages labels"
  on public.pesticide_labels for all
  using (public.current_user_role() in ('officer', 'laboratory'))
  with check (public.current_user_role() in ('officer', 'laboratory'));

-- CROP BATCHES POLICIES
drop policy if exists "Crop batches select policy" on public.crop_batches;
create policy "Crop batches select policy"
  on public.crop_batches for select
  using (auth.uid() = farmer_id or public.current_user_role() in ('officer', 'laboratory', 'exporter'));

drop policy if exists "Farmers insert own crop batches" on public.crop_batches;
create policy "Farmers insert own crop batches"
  on public.crop_batches for insert
  with check (auth.uid() = farmer_id);

drop policy if exists "Farmers or staff update crop batches" on public.crop_batches;
create policy "Farmers or staff update crop batches"
  on public.crop_batches for update
  using (auth.uid() = farmer_id or public.current_user_role() in ('officer', 'laboratory', 'exporter'));

-- SPRAY RECORDS POLICIES
drop policy if exists "Spray records select policy" on public.spray_records;
create policy "Spray records select policy"
  on public.spray_records for select
  using (auth.uid() = farmer_id or public.current_user_role() in ('officer', 'laboratory'));

drop policy if exists "Farmers insert own spray records" on public.spray_records;
create policy "Farmers insert own spray records"
  on public.spray_records for insert
  with check (auth.uid() = farmer_id);

drop policy if exists "Farmers update own spray records" on public.spray_records;
create policy "Farmers update own spray records"
  on public.spray_records for update
  using (auth.uid() = farmer_id)
  with check (auth.uid() = farmer_id);

-- AUDIT HISTORY POLICIES (Read-only for owner/officer/lab; no user UPDATE or DELETE allowed)
drop policy if exists "Spray audit read policy" on public.spray_audit_history;
create policy "Spray audit read policy"
  on public.spray_audit_history for select
  using (auth.uid() = farmer_id or public.current_user_role() in ('officer', 'laboratory'));

-- LAB REPORTS POLICIES
drop policy if exists "Lab reports select policy" on public.lab_reports;
create policy "Lab reports select policy"
  on public.lab_reports for select
  using (auth.uid() = farmer_id or public.current_user_role() in ('officer', 'laboratory', 'exporter'));

drop policy if exists "Laboratory manages lab reports" on public.lab_reports;
create policy "Laboratory manages lab reports"
  on public.lab_reports for all
  using (public.current_user_role() in ('laboratory', 'officer'))
  with check (public.current_user_role() in ('laboratory', 'officer'));

-- EXPORT CONSIGNMENTS POLICIES
drop policy if exists "Consignments select policy" on public.export_consignments;
create policy "Consignments select policy"
  on public.export_consignments for select
  using (auth.uid() = exporter_id or public.current_user_role() in ('officer', 'laboratory'));

drop policy if exists "Exporters manage own consignments" on public.export_consignments;
create policy "Exporters manage own consignments"
  on public.export_consignments for all
  using (auth.uid() = exporter_id or public.current_user_role() = 'officer')
  with check (auth.uid() = exporter_id or public.current_user_role() = 'officer');

drop policy if exists "Consignment batches access policy" on public.consignment_batches;
create policy "Consignment batches access policy"
  on public.consignment_batches for all
  using (
    exists (
      select 1 from public.export_consignments ec
      where ec.id = consignment_id
        and (ec.exporter_id = auth.uid() or public.current_user_role() in ('officer', 'laboratory'))
    )
  );

-- WEATHER PREFERENCES POLICIES
drop policy if exists "Users manage own weather preferences" on public.weather_preferences;
create policy "Users manage own weather preferences"
  on public.weather_preferences for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 11. PUBLIC PRIVACY-SAFE QR CROP PASSPORT RPC
--     Never exposes farmer phone numbers, addresses, or private personal PII!
--     Returns ONLY approved crop batch provenance, sanitized spray/PHI summary,
--     residue lab summary, and consignment summary.
-- -----------------------------------------------------------------------------
create or replace function public.get_public_crop_passport(p_lookup text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_batch public.crop_batches%rowtype;
  v_farm public.farms%rowtype;
  v_sprays jsonb;
  v_lab jsonb;
  v_consignment jsonb;
begin
  select *
  into v_batch
  from public.crop_batches
  where is_public_approved = true
    and (public_passport_id = p_lookup or batch_code = p_lookup)
  limit 1;

  if v_batch.id is null then
    return null;
  end if;

  select * into v_farm from public.farms where id = v_batch.farm_id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'pesticide_name', sr.pesticide_name,
        'active_ingredient', sr.active_ingredient,
        'dosage', sr.dosage,
        'application_method', sr.application_method,
        'field_name', sr.field_name,
        'spray_at', sr.spray_at,
        'phi_days', sr.phi_days,
        'earliest_harvest_date', sr.earliest_harvest_date,
        'phi_status', sr.phi_status
      )
      order by sr.spray_at desc
    ),
    '[]'::jsonb
  )
  into v_sprays
  from public.spray_records sr
  where sr.batch_id = v_batch.id;

  select jsonb_build_object(
    'sample_id', lr.sample_id,
    'laboratory_name', lr.laboratory_name,
    'instrument', lr.instrument,
    'target_country', lr.target_country,
    'test_date', lr.test_date,
    'overall_status', lr.overall_status,
    'analytes', lr.analytes,
    'curcumin_percentage', lr.curcumin_percentage,
    'certificate_hash', lr.certificate_hash
  )
  into v_lab
  from public.lab_reports lr
  where lr.batch_id = v_batch.id
  order by lr.test_date desc
  limit 1;

  select jsonb_build_object(
    'consignment_number', ec.consignment_number,
    'exporter_name', ec.exporter_name,
    'destination_country', ec.destination_country,
    'destination_port', ec.destination_port,
    'status', ec.status,
    'departure_date', ec.departure_date,
    'phytosanitary_cert_id', ec.phytosanitary_cert_id
  )
  into v_consignment
  from public.export_consignments ec
  join public.consignment_batches cb on cb.consignment_id = ec.id
  where cb.batch_id = v_batch.id
  order by ec.created_at desc
  limit 1;

  return jsonb_build_object(
    'public_passport_id', v_batch.public_passport_id,
    'batch_code', v_batch.batch_code,
    'crop_name', v_batch.crop_name,
    'variety', v_batch.variety,
    'planting_date', v_batch.planting_date,
    'harvest_date', v_batch.harvest_date,
    'quantity_tons', v_batch.quantity_tons,
    'grade', v_batch.grade,
    'curcumin_percentage', v_batch.curcumin_percentage,
    'processing_facility', v_batch.processing_facility,
    'port_of_export', v_batch.port_of_export,
    'status', v_batch.status,
    'token_hash', v_batch.token_hash,
    'farm_origin', jsonb_build_object(
      'farm_code', v_farm.farm_code,
      'farm_name', v_farm.name,
      'village', v_farm.village,
      'district', v_farm.district,
      'area_ha', v_farm.area_ha,
      'gi_certified', v_farm.gi_certified,
      'gi_code', v_farm.gi_code
    ),
    'pesticide_history', v_sprays,
    'lab_report', v_lab,
    'consignment', v_consignment
  );
end;
$$;

grant execute on function public.get_public_crop_passport(text) to anon, authenticated;
