-- Phase 0: Shared Infrastructure Migrations
-- Run this in Supabase SQL Editor

-- ========================================
-- 1. Task Status History Table
-- Tracks every status transition for timeline display
-- ========================================
CREATE TABLE IF NOT EXISTS task_status_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  changed_by UUID REFERENCES auth.users(id),
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_task_status_history_task_id ON task_status_history(task_id);
CREATE INDEX IF NOT EXISTS idx_task_status_history_created_at ON task_status_history(created_at);

-- RLS
ALTER TABLE task_status_history ENABLE ROW LEVEL SECURITY;

-- Admins and managers can see all history
CREATE POLICY "Admins can view all status history"
  ON task_status_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('Super Admin', 'Admin', 'Manager')
    )
  );

-- Agents can see history for their assigned tasks
CREATE POLICY "Agents can view assigned task history"
  ON task_status_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM tasks
      WHERE tasks.id = task_status_history.task_id
      AND tasks.assigned_agent_id = auth.uid()
    )
  );

-- Clients can see history for their own tasks
CREATE POLICY "Clients can view own task history"
  ON task_status_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM tasks
      WHERE tasks.id = task_status_history.task_id
      AND tasks.client_id = auth.uid()
    )
  );

-- Authenticated users can insert history entries
CREATE POLICY "Authenticated users can insert status history"
  ON task_status_history FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- ========================================
-- 2. Approvals Table
-- For manager approval workflow
-- ========================================
CREATE TABLE IF NOT EXISTS approvals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Quote', 'Expense', 'Onboarding')),
  priority TEXT NOT NULL DEFAULT 'Normal' CHECK (priority IN ('High', 'Normal')),
  description TEXT NOT NULL DEFAULT '',
  amount NUMERIC(12, 2),
  task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_by UUID REFERENCES auth.users(id),
  reviewed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_approvals_status ON approvals(status);
CREATE INDEX IF NOT EXISTS idx_approvals_type ON approvals(type);

-- RLS
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;

-- Admins, managers can view all approvals
CREATE POLICY "Admins and managers can view approvals"
  ON approvals FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('Super Admin', 'Admin', 'Manager')
    )
  );

-- Admins, managers can update approvals
CREATE POLICY "Admins and managers can update approvals"
  ON approvals FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('Super Admin', 'Admin', 'Manager')
    )
  );

-- Authenticated users can create approvals
CREATE POLICY "Authenticated users can create approvals"
  ON approvals FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- ========================================
-- 3. Ensure notifications table has is_read
-- ========================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'notifications' AND column_name = 'is_read'
  ) THEN
    ALTER TABLE notifications ADD COLUMN is_read BOOLEAN DEFAULT false;
  END IF;
END $$;

-- ========================================
-- 4. Add phone_number and default_location to profiles
-- ========================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'phone_number'
  ) THEN
    ALTER TABLE profiles ADD COLUMN phone_number TEXT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'default_location'
  ) THEN
    ALTER TABLE profiles ADD COLUMN default_location TEXT;
  END IF;
END $$;
