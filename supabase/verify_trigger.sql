-- Verify that the trigger is set up correctly
-- Run this to check if the trigger exists and is working

-- Check if the function exists
SELECT 
  proname as function_name,
  prosecdef as security_definer
FROM pg_proc 
WHERE proname = 'handle_new_user';

-- Check if the trigger exists
SELECT 
  tgname as trigger_name,
  tgrelid::regclass as table_name,
  tgenabled as enabled
FROM pg_trigger 
WHERE tgname = 'on_auth_user_created';

-- Test: Check if a user exists in auth.users but not in public.users
-- (This would indicate the trigger didn't fire)
SELECT 
  au.id,
  au.email,
  au.email_confirmed_at,
  CASE WHEN pu.id IS NULL THEN 'Profile missing!' ELSE 'Profile exists' END as profile_status
FROM auth.users au
LEFT JOIN public.users pu ON au.id = pu.id
ORDER BY au.created_at DESC
LIMIT 10;

