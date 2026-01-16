
-- OneUs Global Services - Supabase Schema

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Profiles Table
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text unique not null,
  full_name text,
  avatar_url text,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- 2. Roles Table
create table public.roles (
  id uuid primary key default uuid_generate_v4(),
  name text unique not null
);

insert into public.roles (name) values 
('Super Admin'), ('Admin'), ('Manager'), ('Agent'), ('Client');

-- 3. User Roles Table
create table public.user_roles (
  user_id uuid references public.profiles(id) on delete cascade,
  role_id uuid references public.roles(id) on delete cascade,
  primary key (user_id, role_id)
);

-- 4. Tasks Table
create type task_status as enum (
  'Draft', 'Submitted', 'Pending Invoice', 'Invoiced', 
  'Payment Pending', 'Paid', 'Assigned', 'In Progress', 
  'Awaiting Report', 'Completed', 'Closed'
);

create table public.tasks (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid references public.profiles(id) not null,
  service_type text not null,
  location text not null,
  instructions text,
  status task_status default 'Draft',
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 5. Task Assignments
create table public.task_assignments (
  task_id uuid references public.tasks(id) on delete cascade primary key,
  agent_id uuid references public.profiles(id),
  manager_id uuid references public.profiles(id),
  assigned_at timestamp with time zone default timezone('utc'::text, now())
);

-- 6. Invoices
create table public.invoices (
  id uuid primary key default uuid_generate_v4(),
  task_id uuid references public.tasks(id) on delete cascade,
  amount decimal(12,2) not null,
  status text default 'unpaid',
  issued_by uuid references public.profiles(id),
  issued_at timestamp with time zone default timezone('utc'::text, now())
);

-- 7. Payments
create table public.payments (
  id uuid primary key default uuid_generate_v4(),
  invoice_id uuid references public.invoices(id) on delete cascade,
  proof_url text not null,
  confirmed_by uuid references public.profiles(id),
  confirmed_at timestamp with time zone,
  status text default 'pending',
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 8. Reports
create table public.reports (
  id uuid primary key default uuid_generate_v4(),
  task_id uuid references public.tasks(id) on delete cascade,
  agent_id uuid references public.profiles(id),
  content text,
  file_urls text[], -- Array of signed URLs or paths
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 9. Audit Logs
create table public.audit_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  payload jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- RLS POLICIES (Summary Examples)
alter table public.profiles enable row level security;
create policy "Users can view their own profile" on public.profiles for select using (auth.uid() = id);

alter table public.tasks enable row level security;
create policy "Clients can view their own tasks" on public.tasks for select using (auth.uid() = client_id);
create policy "Admins can view all tasks" on public.tasks for select using (
  exists (select 1 from user_roles ur join roles r on ur.role_id = r.id where ur.user_id = auth.uid() and r.name in ('Admin', 'Super Admin'))
);

-- STORAGE BUCKETS
-- task-documents (private)
-- payment-proofs (private)
-- reports (private)
