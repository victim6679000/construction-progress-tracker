-- ============================================================================
-- Construction Progress Tracker — Supabase Schema
-- Run this in the Supabase SQL Editor (Project > SQL Editor > New Query)
-- ============================================================================

create extension if not exists "uuid-ossp";

-- ----------------------------------------------------------------------------
-- PROFILES  (extends Supabase auth.users with app-level role info)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'member' check (role in ('admin', 'member')),
  avatar_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profiles are viewable by authenticated users"
  on public.profiles for select
  using (auth.role() = 'authenticated');

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create a profile row whenever a new auth user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------------------------------------------
-- PROJECTS
-- ----------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  client_name text not null default '',
  location text not null default '',
  emirate text default 'Dubai',
  status text not null default 'active' check (status in ('active', 'on_hold', 'completed', 'cancelled')),
  start_date date,
  target_completion_date date,
  cover_image_url text,
  overall_progress numeric(5,2) not null default 0,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_status on public.projects(status);
create index if not exists idx_projects_created_by on public.projects(created_by);

alter table public.projects enable row level security;

create policy "Authenticated users can view all projects"
  on public.projects for select
  using (auth.role() = 'authenticated');

create policy "Authenticated users can create projects"
  on public.projects for insert
  with check (auth.role() = 'authenticated');

create policy "Authenticated users can update projects"
  on public.projects for update
  using (auth.role() = 'authenticated');

create policy "Admins can delete projects"
  on public.projects for delete
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- ----------------------------------------------------------------------------
-- STAGES  (top-level phases, e.g. Design, Structure, MEP, Finishing)
-- Weights across all stages of a project must total 100.
-- ----------------------------------------------------------------------------
create table if not exists public.stages (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  weight numeric(5,2) not null default 0 check (weight >= 0 and weight <= 100),
  sort_order integer not null default 0,
  progress numeric(5,2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_stages_project_id on public.stages(project_id);

alter table public.stages enable row level security;

create policy "Authenticated users can view stages"
  on public.stages for select using (auth.role() = 'authenticated');
create policy "Authenticated users can manage stages"
  on public.stages for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- SUB-STAGES  (granular tasks within a stage, tracked via a 0-100 slider)
-- ----------------------------------------------------------------------------
create table if not exists public.sub_stages (
  id uuid primary key default uuid_generate_v4(),
  stage_id uuid not null references public.stages(id) on delete cascade,
  name text not null,
  progress numeric(5,2) not null default 0 check (progress >= 0 and progress <= 100),
  sort_order integer not null default 0,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_sub_stages_stage_id on public.sub_stages(stage_id);

alter table public.sub_stages enable row level security;

create policy "Authenticated users can view sub_stages"
  on public.sub_stages for select using (auth.role() = 'authenticated');
create policy "Authenticated users can manage sub_stages"
  on public.sub_stages for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- SITE PHOTOS  (progress photos with notes, linked to a stage or sub-stage)
-- ----------------------------------------------------------------------------
create table if not exists public.site_photos (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid not null references public.projects(id) on delete cascade,
  stage_id uuid references public.stages(id) on delete cascade,
  sub_stage_id uuid references public.sub_stages(id) on delete set null,
  storage_path text not null,
  note text default '',
  taken_at timestamptz not null default now(),
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists idx_site_photos_project_id on public.site_photos(project_id);
create index if not exists idx_site_photos_stage_id on public.site_photos(stage_id);

alter table public.site_photos enable row level security;

create policy "Authenticated users can view site_photos"
  on public.site_photos for select using (auth.role() = 'authenticated');
create policy "Authenticated users can manage site_photos"
  on public.site_photos for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- ============================================================================
-- FUNCTIONS + TRIGGERS: automatic weighted progress roll-up
-- sub_stage progress (avg) -> stage.progress -> project.overall_progress
-- ============================================================================

-- Recalculate a stage's progress as the average of its sub-stages
create or replace function public.recalc_stage_progress(p_stage_id uuid)
returns void as $$
declare
  v_avg numeric(5,2);
begin
  select coalesce(avg(progress), 0) into v_avg
  from public.sub_stages
  where stage_id = p_stage_id;

  update public.stages set progress = v_avg where id = p_stage_id;
end;
$$ language plpgsql;

-- Recalculate a project's overall progress as the weighted sum of its stages.
-- If stage weights don't sum to 100, we normalize against the actual total
-- so progress is still meaningful while the user finishes configuring weights.
create or replace function public.recalc_project_progress(p_project_id uuid)
returns void as $$
declare
  v_weighted_sum numeric(10,4);
  v_weight_total numeric(10,4);
  v_overall numeric(5,2);
begin
  select coalesce(sum(weight * progress), 0), coalesce(sum(weight), 0)
  into v_weighted_sum, v_weight_total
  from public.stages
  where project_id = p_project_id;

  if v_weight_total = 0 then
    v_overall := 0;
  else
    v_overall := round((v_weighted_sum / v_weight_total / 100)::numeric, 2);
  end if;

  update public.projects
  set overall_progress = v_overall, updated_at = now()
  where id = p_project_id;
end;
$$ language plpgsql;

-- Trigger: sub_stage change -> recalc parent stage -> recalc parent project
create or replace function public.trg_sub_stage_change()
returns trigger as $$
declare
  v_stage_id uuid;
  v_project_id uuid;
begin
  v_stage_id := coalesce(new.stage_id, old.stage_id);
  perform public.recalc_stage_progress(v_stage_id);

  select project_id into v_project_id from public.stages where id = v_stage_id;
  perform public.recalc_project_progress(v_project_id);

  return coalesce(new, old);
end;
$$ language plpgsql;

drop trigger if exists on_sub_stage_change on public.sub_stages;
create trigger on_sub_stage_change
  after insert or update of progress or delete on public.sub_stages
  for each row execute procedure public.trg_sub_stage_change();

-- Trigger: stage weight change -> recalc parent project
create or replace function public.trg_stage_change()
returns trigger as $$
declare
  v_project_id uuid;
begin
  v_project_id := coalesce(new.project_id, old.project_id);
  perform public.recalc_project_progress(v_project_id);
  return coalesce(new, old);
end;
$$ language plpgsql;

drop trigger if exists on_stage_change on public.stages;
create trigger on_stage_change
  after insert or update of weight, progress or delete on public.stages
  for each row execute procedure public.trg_stage_change();

-- keep updated_at fresh on sub_stages
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists on_sub_stage_updated on public.sub_stages;
create trigger on_sub_stage_updated
  before update on public.sub_stages
  for each row execute procedure public.set_updated_at();

-- ============================================================================
-- STORAGE: bucket + policies for site photos and project cover images
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('site-photos', 'site-photos', true)
on conflict (id) do nothing;

create policy "Authenticated users can upload site photos"
  on storage.objects for insert
  with check (bucket_id = 'site-photos' and auth.role() = 'authenticated');

create policy "Anyone can view site photos"
  on storage.objects for select
  using (bucket_id = 'site-photos');

create policy "Authenticated users can delete site photos"
  on storage.objects for delete
  using (bucket_id = 'site-photos' and auth.role() = 'authenticated');

-- ============================================================================
-- SEED: default stage template (optional convenience for new projects)
-- ============================================================================
-- Suggested default stages a user can apply when creating a project:
--   Design & Approvals      15%
--   Foundation & Structure  25%
--   MEP Rough-in            20%
--   Facade & Envelope       15%
--   Interior Finishing      20%
--   Handover & Snagging      5%
-- These are inserted client-side via lib/constants.ts, not enforced in SQL,
-- since every project's breakdown can differ.
