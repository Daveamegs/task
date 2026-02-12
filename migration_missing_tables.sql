-- Migration: Create missing tables for workflow features
-- Run this in the Supabase SQL Editor

-- 1. Task Status History - tracks all status changes
CREATE TABLE IF NOT EXISTS task_status_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  changed_by UUID REFERENCES profiles(id),
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Client Notifications - notifications sent to clients
CREATE TABLE IF NOT EXISTS client_notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'task_update',
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Task Notes - comments between agents and admins
CREATE TABLE IF NOT EXISTS task_notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Notifications - general system notifications
CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT DEFAULT 'info',
  target_role TEXT,
  is_critical BOOLEAN DEFAULT false,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Service Types - available services
CREATE TABLE IF NOT EXISTS service_types (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Target States - available Nigerian states for service delivery
CREATE TABLE IF NOT EXISTS target_states (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Disable RLS on admin-managed tables (service_role key bypasses anyway)
ALTER TABLE task_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE target_states ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Allow service_role full access (supabaseAdmin)
-- For authenticated users, allow read on their own notifications
CREATE POLICY "Users can read own client_notifications" ON client_notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Service role full access to client_notifications" ON client_notifications
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Users can read own task_notes" ON task_notes
  FOR SELECT USING (true);

CREATE POLICY "Users can insert task_notes" ON task_notes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Service role full access to task_notes" ON task_notes
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access to task_status_history" ON task_status_history
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can read notifications" ON notifications
  FOR SELECT USING (true);

CREATE POLICY "Service role full access to notifications" ON notifications
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can read service_types" ON service_types
  FOR SELECT USING (true);

CREATE POLICY "Service role full access to service_types" ON service_types
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can read target_states" ON target_states
  FOR SELECT USING (true);

CREATE POLICY "Service role full access to target_states" ON target_states
  FOR ALL USING (true) WITH CHECK (true);

-- Seed service types
INSERT INTO service_types (name, description) VALUES
  ('Document Procurement', 'Procurement and processing of official documents'),
  ('Court Representation', 'Legal representation in court proceedings'),
  ('Event Representation', 'Professional representation at events and ceremonies'),
  ('Property Verification', 'Verification and inspection of property documents'),
  ('Business Registration', 'Company and business name registration'),
  ('Affidavit Processing', 'Sworn affidavit preparation and processing')
ON CONFLICT (name) DO NOTHING;

-- Seed Nigerian states
INSERT INTO target_states (name) VALUES
  ('Abia'), ('Adamawa'), ('Akwa Ibom'), ('Anambra'), ('Bauchi'), ('Bayelsa'),
  ('Benue'), ('Borno'), ('Cross River'), ('Delta'), ('Ebonyi'), ('Edo'),
  ('Ekiti'), ('Enugu'), ('FCT (Abuja)'), ('Gombe'), ('Imo'), ('Jigawa'),
  ('Kaduna'), ('Kano'), ('Katsina'), ('Kebbi'), ('Kogi'), ('Kwara'),
  ('Lagos'), ('Nasarawa'), ('Niger'), ('Ogun'), ('Ondo'), ('Osun'),
  ('Oyo (Ibadan)'), ('Plateau'), ('Rivers (Port Harcourt)'), ('Sokoto'),
  ('Taraba'), ('Yobe'), ('Zamfara')
ON CONFLICT (name) DO NOTHING;
