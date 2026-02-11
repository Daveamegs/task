-- ============================================
-- SQL Migrations for Admin Platform Upgrade
-- ============================================

-- 1. Internal notes for tasks
CREATE TABLE IF NOT EXISTS public.task_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id),
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- RLS for task_notes
ALTER TABLE public.task_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage task notes"
  ON public.task_notes
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('Super Admin', 'Admin', 'Manager')
    )
  );

CREATE POLICY "Agents can view notes on their tasks"
  ON public.task_notes
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tasks
      WHERE tasks.id = task_notes.task_id
      AND tasks.assigned_agent_id = auth.uid()
    )
  );

-- 2. Role permissions persistence
CREATE TABLE IF NOT EXISTS public.role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  capability text NOT NULL,
  role_name text NOT NULL,
  granted boolean DEFAULT false,
  UNIQUE(capability, role_name)
);

-- RLS for role_permissions
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage role permissions"
  ON public.role_permissions
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('Super Admin', 'Admin')
    )
  );

CREATE POLICY "All authenticated users can view role permissions"
  ON public.role_permissions
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- 3. System settings
CREATE TABLE IF NOT EXISTS public.system_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz DEFAULT now()
);

-- RLS for system_settings
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage system settings"
  ON public.system_settings
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('Super Admin', 'Admin')
    )
  );

CREATE POLICY "All authenticated users can view system settings"
  ON public.system_settings
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- 4. Icon column for service types
ALTER TABLE public.service_types ADD COLUMN IF NOT EXISTS icon text DEFAULT '';
