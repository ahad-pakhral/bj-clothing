-- ============================================
-- Super Admin Migration
-- ============================================
-- This migration adds super_admin role support and protections

-- Step 1: Update users table to allow 'super_admin' role
ALTER TABLE users 
  DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE users 
  ADD CONSTRAINT users_role_check 
  CHECK (role IN ('user', 'admin', 'super_admin'));

-- Step 2: Create function to prevent admins from changing super_admin role
CREATE OR REPLACE FUNCTION prevent_super_admin_role_change()
RETURNS TRIGGER AS $$
BEGIN
  -- If trying to change FROM super_admin to something else
  IF OLD.role = 'super_admin' AND NEW.role != 'super_admin' THEN
    RAISE EXCEPTION 'Cannot change super_admin role. Only super_admin can modify super_admin accounts.';
  END IF;
  
  -- If trying to change TO super_admin (only super_admin can create super_admin)
  IF OLD.role != 'super_admin' AND NEW.role = 'super_admin' THEN
    -- Check if current user is super_admin (we'll handle this at application level)
    -- Database-level: We allow it but will check in application code
    RAISE NOTICE 'Role changed to super_admin - this should only be done by existing super_admin';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 3: Create trigger to enforce super_admin protection
DROP TRIGGER IF EXISTS trigger_prevent_super_admin_change ON users;
CREATE TRIGGER trigger_prevent_super_admin_change
  BEFORE UPDATE ON users
  FOR EACH ROW
  WHEN (OLD.role IS DISTINCT FROM NEW.role)
  EXECUTE FUNCTION prevent_super_admin_role_change();

-- Step 4: Set alik123kh@gmail.com as super_admin
-- First, check if the user exists
DO $$
DECLARE
  user_email TEXT := 'alik123kh@gmail.com';
  user_exists BOOLEAN;
BEGIN
  -- Check if user exists
  SELECT EXISTS(SELECT 1 FROM users WHERE email = user_email) INTO user_exists;
  
  IF user_exists THEN
    -- Update existing user to super_admin
    UPDATE users 
    SET role = 'super_admin', updated_at = NOW()
    WHERE email = user_email;
    
    RAISE NOTICE 'User % has been set as super_admin', user_email;
  ELSE
    -- Create new super_admin user (if they don't exist yet)
    -- Note: You'll need to set password_hash separately
    INSERT INTO users (uid, email, display_name, role, created_at, updated_at)
    VALUES (
      'super_admin_' || extract(epoch from now())::bigint,
      user_email,
      'alik123kh',
      'super_admin',
      NOW(),
      NOW()
    )
    ON CONFLICT (email) DO UPDATE
    SET role = 'super_admin', updated_at = NOW();
    
    RAISE NOTICE 'Super admin user % created (password_hash needs to be set separately)', user_email;
  END IF;
END $$;

-- Step 5: Create index for faster role lookups
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Verification query (run this to check):
-- SELECT id, email, display_name, role FROM users WHERE email = 'alik123kh@gmail.com';

