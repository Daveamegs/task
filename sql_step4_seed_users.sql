-- STEP 4: Seed test users (run AFTER steps 1-3 succeed)
-- Each user block is independent

-- Client: Adebayo Johnson
DO $$
DECLARE v_id uuid := uuid_generate_v4();
BEGIN
  INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at, confirmation_token, recovery_token)
  VALUES (v_id, '00000000-0000-0000-0000-000000000000', 'adebayo.johnson@oneus.com', crypt('Client@123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"email":"adebayo.johnson@oneus.com","email_verified":true}', 'authenticated', 'authenticated', now()-interval '30 days', now(), '', '');
  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (uuid_generate_v4(), v_id, json_build_object('sub',v_id,'email','adebayo.johnson@oneus.com','email_verified',true)::jsonb, 'email', v_id::text, now(), now(), now());
  INSERT INTO public.profiles (id, email, full_name, role, phone, status, location, created_at)
  VALUES (v_id, 'adebayo.johnson@oneus.com', 'Adebayo Johnson', 'Customer', '+234 801 234 5678', 'active', 'Lagos', now()-interval '30 days');
  RAISE NOTICE 'Created: Adebayo Johnson (Client)';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Skipped Adebayo Johnson: %', SQLERRM;
END $$;

-- Client: Fatima Bello
DO $$
DECLARE v_id uuid := uuid_generate_v4();
BEGIN
  INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at, confirmation_token, recovery_token)
  VALUES (v_id, '00000000-0000-0000-0000-000000000000', 'fatima.bello@oneus.com', crypt('Client@123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"email":"fatima.bello@oneus.com","email_verified":true}', 'authenticated', 'authenticated', now()-interval '25 days', now(), '', '');
  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (uuid_generate_v4(), v_id, json_build_object('sub',v_id,'email','fatima.bello@oneus.com','email_verified',true)::jsonb, 'email', v_id::text, now(), now(), now());
  INSERT INTO public.profiles (id, email, full_name, role, phone, status, location, created_at)
  VALUES (v_id, 'fatima.bello@oneus.com', 'Fatima Bello', 'Customer', '+234 802 345 6789', 'active', 'Abuja (FCT)', now()-interval '25 days');
  RAISE NOTICE 'Created: Fatima Bello (Client)';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Skipped Fatima Bello: %', SQLERRM;
END $$;

-- Client: Chidi Okafor
DO $$
DECLARE v_id uuid := uuid_generate_v4();
BEGIN
  INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at, confirmation_token, recovery_token)
  VALUES (v_id, '00000000-0000-0000-0000-000000000000', 'chidi.okafor@oneus.com', crypt('Client@123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"email":"chidi.okafor@oneus.com","email_verified":true}', 'authenticated', 'authenticated', now()-interval '20 days', now(), '', '');
  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (uuid_generate_v4(), v_id, json_build_object('sub',v_id,'email','chidi.okafor@oneus.com','email_verified',true)::jsonb, 'email', v_id::text, now(), now(), now());
  INSERT INTO public.profiles (id, email, full_name, role, phone, status, location, created_at)
  VALUES (v_id, 'chidi.okafor@oneus.com', 'Chidi Okafor', 'Customer', '+234 803 456 7890', 'active', 'Rivers', now()-interval '20 days');
  RAISE NOTICE 'Created: Chidi Okafor (Client)';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Skipped Chidi Okafor: %', SQLERRM;
END $$;

-- Agent: Emeka Nwankwo
DO $$
DECLARE v_id uuid := uuid_generate_v4();
BEGIN
  INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at, confirmation_token, recovery_token)
  VALUES (v_id, '00000000-0000-0000-0000-000000000000', 'emeka.nwankwo@oneus.com', crypt('Agent@123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"email":"emeka.nwankwo@oneus.com","email_verified":true}', 'authenticated', 'authenticated', now()-interval '45 days', now(), '', '');
  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (uuid_generate_v4(), v_id, json_build_object('sub',v_id,'email','emeka.nwankwo@oneus.com','email_verified',true)::jsonb, 'email', v_id::text, now(), now(), now());
  INSERT INTO public.profiles (id, email, full_name, role, phone, status, location, created_at)
  VALUES (v_id, 'emeka.nwankwo@oneus.com', 'Emeka Nwankwo', 'Agent', '+234 804 567 8901', 'active', 'Lagos', now()-interval '45 days');
  RAISE NOTICE 'Created: Emeka Nwankwo (Agent)';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Skipped Emeka Nwankwo: %', SQLERRM;
END $$;

-- Agent: Aisha Mohammed
DO $$
DECLARE v_id uuid := uuid_generate_v4();
BEGIN
  INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at, confirmation_token, recovery_token)
  VALUES (v_id, '00000000-0000-0000-0000-000000000000', 'aisha.mohammed@oneus.com', crypt('Agent@123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"email":"aisha.mohammed@oneus.com","email_verified":true}', 'authenticated', 'authenticated', now()-interval '40 days', now(), '', '');
  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (uuid_generate_v4(), v_id, json_build_object('sub',v_id,'email','aisha.mohammed@oneus.com','email_verified',true)::jsonb, 'email', v_id::text, now(), now(), now());
  INSERT INTO public.profiles (id, email, full_name, role, phone, status, location, created_at)
  VALUES (v_id, 'aisha.mohammed@oneus.com', 'Aisha Mohammed', 'Agent', '+234 805 678 9012', 'active', 'Kano', now()-interval '40 days');
  RAISE NOTICE 'Created: Aisha Mohammed (Agent)';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Skipped Aisha Mohammed: %', SQLERRM;
END $$;

-- Manager: Oluwaseun Adeyemi
DO $$
DECLARE v_id uuid := uuid_generate_v4();
BEGIN
  INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at, confirmation_token, recovery_token)
  VALUES (v_id, '00000000-0000-0000-0000-000000000000', 'oluwaseun.adeyemi@oneus.com', crypt('Manager@123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"email":"oluwaseun.adeyemi@oneus.com","email_verified":true}', 'authenticated', 'authenticated', now()-interval '60 days', now(), '', '');
  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (uuid_generate_v4(), v_id, json_build_object('sub',v_id,'email','oluwaseun.adeyemi@oneus.com','email_verified',true)::jsonb, 'email', v_id::text, now(), now(), now());
  INSERT INTO public.profiles (id, email, full_name, role, phone, status, location, created_at)
  VALUES (v_id, 'oluwaseun.adeyemi@oneus.com', 'Oluwaseun Adeyemi', 'Manager', '+234 806 789 0123', 'active', 'Oyo', now()-interval '60 days');
  RAISE NOTICE 'Created: Oluwaseun Adeyemi (Manager)';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Skipped Oluwaseun Adeyemi: %', SQLERRM;
END $$;

-- Client (inactive): Grace Eze
DO $$
DECLARE v_id uuid := uuid_generate_v4();
BEGIN
  INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at, confirmation_token, recovery_token)
  VALUES (v_id, '00000000-0000-0000-0000-000000000000', 'grace.eze@oneus.com', crypt('Client@123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"email":"grace.eze@oneus.com","email_verified":true}', 'authenticated', 'authenticated', now()-interval '90 days', now(), '', '');
  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (uuid_generate_v4(), v_id, json_build_object('sub',v_id,'email','grace.eze@oneus.com','email_verified',true)::jsonb, 'email', v_id::text, now(), now(), now());
  INSERT INTO public.profiles (id, email, full_name, role, phone, status, location, created_at)
  VALUES (v_id, 'grace.eze@oneus.com', 'Grace Eze', 'Customer', '+234 807 890 1234', 'inactive', 'Lagos', now()-interval '90 days');
  RAISE NOTICE 'Created: Grace Eze (Client)';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Skipped Grace Eze: %', SQLERRM;
END $$;
