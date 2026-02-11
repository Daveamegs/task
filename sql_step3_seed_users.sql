-- STEP 3: Enable extensions needed for user creation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Update existing admin with new columns
UPDATE public.profiles
SET phone = '+234 800 000 0000',
    status = 'active',
    location = 'Lagos',
    created_at = COALESCE(created_at, updated_at, now())
WHERE email = 'naveen@stallioni.com';
