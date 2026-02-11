-- ============================================================
-- STEP 1: Enable required extensions
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- STEP 2: Add missing columns to profiles table
-- ============================================================
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone text DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS status text DEFAULT 'active';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS location text DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

-- ============================================================
-- STEP 3: Drop ALL existing RLS policies on profiles
-- ============================================================
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON public.profiles;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile." ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile." ON public.profiles;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.profiles;
DROP POLICY IF EXISTS "Enable update for users based on id" ON public.profiles;

-- ============================================================
-- STEP 4: Enable RLS and create new policies
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Users can see their own profile
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

-- Admins can see ALL profiles
CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin'
  );

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Admins can update ALL profiles
CREATE POLICY "Admins can update all profiles"
  ON public.profiles FOR UPDATE
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin'
  );

-- Users can insert their own profile (signUp flow)
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Admins can insert any profile
CREATE POLICY "Admins can insert profiles"
  ON public.profiles FOR INSERT
  WITH CHECK (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin'
  );

-- Admins can delete profiles
CREATE POLICY "Admins can delete profiles"
  ON public.profiles FOR DELETE
  USING (
    (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Admin'
  );

-- ============================================================
-- STEP 5: Update existing admin with new columns
-- ============================================================
UPDATE public.profiles
SET phone = '+234 800 000 0000',
    status = 'active',
    location = 'Lagos',
    created_at = COALESCE(created_at, updated_at, now())
WHERE email = 'naveen@stallioni.com';

-- ============================================================
-- STEP 6: Seed test users
-- ============================================================

-- Client 1: Adebayo Johnson
INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at, confirmation_token, recovery_token)
VALUES (uuid_generate_v4(), '00000000-0000-0000-0000-000000000000', 'adebayo.johnson@oneus.com', crypt('Client@123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"email":"adebayo.johnson@oneus.com","email_verified":true,"phone_verified":false}', 'authenticated', 'authenticated', now() - interval '30 days', now(), '', '')
ON CONFLICT (email) DO NOTHING;

INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
SELECT uuid_generate_v4(), u.id, json_build_object('sub', u.id, 'email', u.email, 'email_verified', true, 'phone_verified', false)::jsonb, 'email', u.id::text, now(), now(), now()
FROM auth.users u WHERE u.email = 'adebayo.johnson@oneus.com'
ON CONFLICT DO NOTHING;

INSERT INTO public.profiles (id, email, full_name, role, phone, status, location, created_at)
SELECT u.id, 'adebayo.johnson@oneus.com', 'Adebayo Johnson', 'Customer', '+234 801 234 5678', 'active', 'Lagos', now() - interval '30 days'
FROM auth.users u WHERE u.email = 'adebayo.johnson@oneus.com'
ON CONFLICT (id) DO NOTHING;

-- Client 2: Fatima Bello
INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at, confirmation_token, recovery_token)
VALUES (uuid_generate_v4(), '00000000-0000-0000-0000-000000000000', 'fatima.bello@oneus.com', crypt('Client@123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"email":"fatima.bello@oneus.com","email_verified":true,"phone_verified":false}', 'authenticated', 'authenticated', now() - interval '25 days', now(), '', '')
ON CONFLICT (email) DO NOTHING;

INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
SELECT uuid_generate_v4(), u.id, json_build_object('sub', u.id, 'email', u.email, 'email_verified', true, 'phone_verified', false)::jsonb, 'email', u.id::text, now(), now(), now()
FROM auth.users u WHERE u.email = 'fatima.bello@oneus.com'
ON CONFLICT DO NOTHING;

INSERT INTO public.profiles (id, email, full_name, role, phone, status, location, created_at)
SELECT u.id, 'fatima.bello@oneus.com', 'Fatima Bello', 'Customer', '+234 802 345 6789', 'active', 'Abuja (FCT)', now() - interval '25 days'
FROM auth.users u WHERE u.email = 'fatima.bello@oneus.com'
ON CONFLICT (id) DO NOTHING;

-- Client 3: Chidi Okafor
INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at, confirmation_token, recovery_token)
VALUES (uuid_generate_v4(), '00000000-0000-0000-0000-000000000000', 'chidi.okafor@oneus.com', crypt('Client@123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"email":"chidi.okafor@oneus.com","email_verified":true,"phone_verified":false}', 'authenticated', 'authenticated', now() - interval '20 days', now(), '', '')
ON CONFLICT (email) DO NOTHING;

INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
SELECT uuid_generate_v4(), u.id, json_build_object('sub', u.id, 'email', u.email, 'email_verified', true, 'phone_verified', false)::jsonb, 'email', u.id::text, now(), now(), now()
FROM auth.users u WHERE u.email = 'chidi.okafor@oneus.com'
ON CONFLICT DO NOTHING;

INSERT INTO public.profiles (id, email, full_name, role, phone, status, location, created_at)
SELECT u.id, 'chidi.okafor@oneus.com', 'Chidi Okafor', 'Customer', '+234 803 456 7890', 'active', 'Rivers', now() - interval '20 days'
FROM auth.users u WHERE u.email = 'chidi.okafor@oneus.com'
ON CONFLICT (id) DO NOTHING;

-- Agent 1: Emeka Nwankwo
INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at, confirmation_token, recovery_token)
VALUES (uuid_generate_v4(), '00000000-0000-0000-0000-000000000000', 'emeka.nwankwo@oneus.com', crypt('Agent@123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"email":"emeka.nwankwo@oneus.com","email_verified":true,"phone_verified":false}', 'authenticated', 'authenticated', now() - interval '45 days', now(), '', '')
ON CONFLICT (email) DO NOTHING;

INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
SELECT uuid_generate_v4(), u.id, json_build_object('sub', u.id, 'email', u.email, 'email_verified', true, 'phone_verified', false)::jsonb, 'email', u.id::text, now(), now(), now()
FROM auth.users u WHERE u.email = 'emeka.nwankwo@oneus.com'
ON CONFLICT DO NOTHING;

INSERT INTO public.profiles (id, email, full_name, role, phone, status, location, created_at)
SELECT u.id, 'emeka.nwankwo@oneus.com', 'Emeka Nwankwo', 'Agent', '+234 804 567 8901', 'active', 'Lagos', now() - interval '45 days'
FROM auth.users u WHERE u.email = 'emeka.nwankwo@oneus.com'
ON CONFLICT (id) DO NOTHING;

-- Agent 2: Aisha Mohammed
INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at, confirmation_token, recovery_token)
VALUES (uuid_generate_v4(), '00000000-0000-0000-0000-000000000000', 'aisha.mohammed@oneus.com', crypt('Agent@123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"email":"aisha.mohammed@oneus.com","email_verified":true,"phone_verified":false}', 'authenticated', 'authenticated', now() - interval '40 days', now(), '', '')
ON CONFLICT (email) DO NOTHING;

INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
SELECT uuid_generate_v4(), u.id, json_build_object('sub', u.id, 'email', u.email, 'email_verified', true, 'phone_verified', false)::jsonb, 'email', u.id::text, now(), now(), now()
FROM auth.users u WHERE u.email = 'aisha.mohammed@oneus.com'
ON CONFLICT DO NOTHING;

INSERT INTO public.profiles (id, email, full_name, role, phone, status, location, created_at)
SELECT u.id, 'aisha.mohammed@oneus.com', 'Aisha Mohammed', 'Agent', '+234 805 678 9012', 'active', 'Kano', now() - interval '40 days'
FROM auth.users u WHERE u.email = 'aisha.mohammed@oneus.com'
ON CONFLICT (id) DO NOTHING;

-- Manager: Oluwaseun Adeyemi
INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at, confirmation_token, recovery_token)
VALUES (uuid_generate_v4(), '00000000-0000-0000-0000-000000000000', 'oluwaseun.adeyemi@oneus.com', crypt('Manager@123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"email":"oluwaseun.adeyemi@oneus.com","email_verified":true,"phone_verified":false}', 'authenticated', 'authenticated', now() - interval '60 days', now(), '', '')
ON CONFLICT (email) DO NOTHING;

INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
SELECT uuid_generate_v4(), u.id, json_build_object('sub', u.id, 'email', u.email, 'email_verified', true, 'phone_verified', false)::jsonb, 'email', u.id::text, now(), now(), now()
FROM auth.users u WHERE u.email = 'oluwaseun.adeyemi@oneus.com'
ON CONFLICT DO NOTHING;

INSERT INTO public.profiles (id, email, full_name, role, phone, status, location, created_at)
SELECT u.id, 'oluwaseun.adeyemi@oneus.com', 'Oluwaseun Adeyemi', 'Manager', '+234 806 789 0123', 'active', 'Oyo', now() - interval '60 days'
FROM auth.users u WHERE u.email = 'oluwaseun.adeyemi@oneus.com'
ON CONFLICT (id) DO NOTHING;

-- Client 4: Grace Eze (inactive)
INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at, confirmation_token, recovery_token)
VALUES (uuid_generate_v4(), '00000000-0000-0000-0000-000000000000', 'grace.eze@oneus.com', crypt('Client@123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"email":"grace.eze@oneus.com","email_verified":true,"phone_verified":false}', 'authenticated', 'authenticated', now() - interval '90 days', now(), '', '')
ON CONFLICT (email) DO NOTHING;

INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
SELECT uuid_generate_v4(), u.id, json_build_object('sub', u.id, 'email', u.email, 'email_verified', true, 'phone_verified', false)::jsonb, 'email', u.id::text, now(), now(), now()
FROM auth.users u WHERE u.email = 'grace.eze@oneus.com'
ON CONFLICT DO NOTHING;

INSERT INTO public.profiles (id, email, full_name, role, phone, status, location, created_at)
SELECT u.id, 'grace.eze@oneus.com', 'Grace Eze', 'Customer', '+234 807 890 1234', 'inactive', 'Lagos', now() - interval '90 days'
FROM auth.users u WHERE u.email = 'grace.eze@oneus.com'
ON CONFLICT (id) DO NOTHING;
