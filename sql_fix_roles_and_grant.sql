-- Fix role names: Change "Client" to "Customer"
UPDATE public.profiles SET role = 'Customer' WHERE role = 'Client';

-- Grant function access to authenticated users
GRANT EXECUTE ON FUNCTION get_all_profiles() TO authenticated;
GRANT EXECUTE ON FUNCTION get_all_profiles() TO anon;

-- Verify profiles
SELECT full_name, role, email, status FROM public.profiles;
