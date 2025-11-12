import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please check your .env.local file.');
}

// Client for browser/client-side (uses anon key)
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Server-side client with service role (for admin operations)
// This bypasses Row Level Security (RLS) - use with caution!
export function getSupabaseAdmin() {
  console.log('[SUPABASE ADMIN] Initializing admin client...');
  console.log('[SUPABASE ADMIN] Supabase URL:', supabaseUrl?.substring(0, 30) + '...');
  
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  
  if (!serviceRoleKey) {
    console.error('[SUPABASE ADMIN] Missing SUPABASE_SERVICE_ROLE_KEY environment variable.');
    const supabaseEnvVars = Object.keys(process.env).filter(k => k.includes('SUPABASE'));
    console.error('[SUPABASE ADMIN] Available env vars:', supabaseEnvVars);
    throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY environment variable.');
  }
  
  // Trim whitespace in case there are any spaces
  const trimmedKey = serviceRoleKey.trim();
  
  // Log key info for debugging (don't log the actual key for security)
  console.log('[SUPABASE ADMIN] Service role key found');
  console.log('[SUPABASE ADMIN] Service role key length:', trimmedKey.length);
  console.log('[SUPABASE ADMIN] Service role key starts with:', trimmedKey.substring(0, 15) + '...');
  console.log('[SUPABASE ADMIN] Service role key ends with:', '...' + trimmedKey.substring(trimmedKey.length - 10));
  
  if (trimmedKey.length < 20) {
    console.error('[SUPABASE ADMIN] Service role key appears to be too short. Expected ~100+ characters.');
    throw new Error('Invalid SUPABASE_SERVICE_ROLE_KEY: Key appears to be too short or incorrect.');
  }
  
  console.log('[SUPABASE ADMIN] Creating Supabase client with service role key...');
  const client = createClient(supabaseUrl!, trimmedKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
  console.log('[SUPABASE ADMIN] Supabase admin client created successfully');
  
  return client;
}

// Server-side client for API routes (uses anon key with RLS)
export function getSupabaseServer() {
  return createClient(supabaseUrl!, supabaseAnonKey!, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}

