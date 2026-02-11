-- Delete broken admin user completely and recreate with identity
DO $$
DECLARE
  v_id uuid;
  v_check uuid;
BEGIN
  -- Remove existing broken admin (identities cascade from auth.users)
  SELECT id INTO v_check FROM auth.users WHERE email = 'naveen@stallioni.com';
  IF v_check IS NOT NULL THEN
    DELETE FROM public.profiles WHERE id = v_check;
    DELETE FROM auth.identities WHERE user_id = v_check;
    DELETE FROM auth.users WHERE id = v_check;
  END IF;

  -- Recreate admin user
  v_id := uuid_generate_v4();

  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, aud, role,
    created_at, updated_at, confirmation_token, recovery_token
  )
  VALUES (
    v_id, '00000000-0000-0000-0000-000000000000',
    'naveen@stallioni.com', crypt('Stl@A662', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}',
    '{"email":"naveen@stallioni.com","email_verified":true,"phone_verified":false}',
    'authenticated', 'authenticated',
    now(), now(), '', ''
  );

  -- Create identity record (required for login)
  INSERT INTO auth.identities (
    id, user_id, identity_data, provider, provider_id,
    last_sign_in_at, created_at, updated_at
  )
  VALUES (
    uuid_generate_v4(), v_id,
    json_build_object('sub', v_id, 'email', 'naveen@stallioni.com', 'email_verified', true, 'phone_verified', false)::jsonb,
    'email', v_id::text,
    now(), now(), now()
  );

  -- Create profile
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (v_id, 'naveen@stallioni.com', 'System Admin', 'Admin');
END $$;
