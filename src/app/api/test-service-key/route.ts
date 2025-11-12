import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { addSecurityHeaders } from '@/lib/security-headers';
import jwt from 'jsonwebtoken';

/**
 * Test endpoint to verify service role key is working
 * GET /api/test-service-key
 */
export async function GET() {
  try {
    console.log('[TEST SERVICE KEY] ============================================');
    console.log('[TEST SERVICE KEY] Starting service role key test...');
    console.log('[TEST SERVICE KEY] Environment check:');
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    
    console.log('[TEST SERVICE KEY] - NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? `${supabaseUrl.substring(0, 30)}...` : 'NOT SET');
    console.log('[TEST SERVICE KEY] - NEXT_PUBLIC_SUPABASE_ANON_KEY:', anonKey ? `SET (length: ${anonKey.length})` : 'NOT SET');
    console.log('[TEST SERVICE KEY] - SUPABASE_SERVICE_ROLE_KEY:', serviceRoleKey ? `SET (length: ${serviceRoleKey.length})` : 'NOT SET');
    
    if (serviceRoleKey) {
      const trimmed = serviceRoleKey.trim();
      console.log('[TEST SERVICE KEY] - Service role key starts with:', trimmed.substring(0, 20) + '...');
      console.log('[TEST SERVICE KEY] - Service role key ends with:', '...' + trimmed.substring(trimmed.length - 15));
      console.log('[TEST SERVICE KEY] - Key contains spaces:', trimmed !== serviceRoleKey ? 'YES (trimmed)' : 'NO');
      console.log('[TEST SERVICE KEY] - Key contains newlines:', serviceRoleKey.includes('\n') || serviceRoleKey.includes('\r') ? 'YES' : 'NO');
      
      // Check if service role key is the same as anon key (common mistake)
      if (anonKey && trimmed === anonKey.trim()) {
        console.error('[TEST SERVICE KEY] ⚠️  WARNING: Service role key is the SAME as anon key!');
        console.error('[TEST SERVICE KEY] This is incorrect - you need the service_role key, not the anon key.');
        return addSecurityHeaders(NextResponse.json({
          success: false,
          error: 'Service role key is the same as anon key',
          details: {
            message: 'The SUPABASE_SERVICE_ROLE_KEY appears to be the same as NEXT_PUBLIC_SUPABASE_ANON_KEY. You need to use the service_role key from Supabase Dashboard → Settings → API.',
          },
          troubleshooting: [
            '1. Go to Supabase Dashboard → Settings → API',
            '2. Find the "service_role" key (it should be different from the "anon" key)',
            '3. Copy the service_role key and update SUPABASE_SERVICE_ROLE_KEY in .env.local',
            '4. Restart your dev server',
          ],
        }, { status: 500 }));
      }
      
      // Decode JWT to verify the key matches the project
      try {
        const decoded = jwt.decode(trimmed, { complete: true });
        if (decoded && typeof decoded === 'object' && decoded.payload) {
          const payload = decoded.payload as any;
          console.log('[TEST SERVICE KEY] JWT payload (first 200 chars):', JSON.stringify(payload).substring(0, 200));
          console.log('[TEST SERVICE KEY] JWT role:', payload.role);
          console.log('[TEST SERVICE KEY] JWT ref:', payload.ref);
          
          // Extract project ref from URL
          const urlRef = supabaseUrl?.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];
          console.log('[TEST SERVICE KEY] URL project ref:', urlRef);
          
          if (payload.ref && urlRef && payload.ref !== urlRef) {
            console.error('[TEST SERVICE KEY] ⚠️  PROJECT MISMATCH!');
            console.error(`[TEST SERVICE KEY] Key is for project: ${payload.ref}, but URL is for: ${urlRef}`);
            return addSecurityHeaders(NextResponse.json({
              success: false,
              error: 'Service role key does not match project URL',
              details: {
                message: `The service role key is for project "${payload.ref}" but your URL is for project "${urlRef}". They must match.`,
                keyProject: payload.ref,
                urlProject: urlRef,
              },
              troubleshooting: [
                '1. Verify you are using the correct Supabase project',
                '2. Copy the service_role key from the same project as your NEXT_PUBLIC_SUPABASE_URL',
                '3. Update SUPABASE_SERVICE_ROLE_KEY in .env.local',
                '4. Restart your dev server',
              ],
            }, { status: 500 }));
          }
        }
      } catch (jwtError: any) {
        console.warn('[TEST SERVICE KEY] Could not decode JWT:', jwtError.message);
      }
    }
    
    // First, test the key directly with REST API to get clearer error messages
    console.log('[TEST SERVICE KEY] Testing service role key with direct REST API call...');
    const trimmedKey = serviceRoleKey!.trim();
    const testUrl = `${supabaseUrl}/rest/v1/users?select=id&limit=1`;
    
    try {
      const restResponse = await fetch(testUrl, {
        method: 'GET',
        headers: {
          'apikey': trimmedKey,
          'Authorization': `Bearer ${trimmedKey}`,
          'Content-Type': 'application/json',
        },
      });
      
      console.log('[TEST SERVICE KEY] REST API response status:', restResponse.status);
      const restText = await restResponse.text();
      console.log('[TEST SERVICE KEY] REST API response:', restText.substring(0, 200));
      
      if (!restResponse.ok) {
        let restError;
        try {
          restError = JSON.parse(restText);
        } catch {
          restError = { message: restText };
        }
        console.error('[TEST SERVICE KEY] REST API error:', restError);
        
        return addSecurityHeaders(NextResponse.json({
          success: false,
          error: 'Service role key test failed (REST API)',
          details: {
            status: restResponse.status,
            statusText: restResponse.statusText,
            error: restError,
          },
          troubleshooting: [
            '1. Go to your Supabase Dashboard → Settings → API',
            '2. Verify you are copying the "service_role" key (NOT the "anon" key)',
            '3. The key should be different from NEXT_PUBLIC_SUPABASE_ANON_KEY',
            '4. Ensure the key matches the project URL (same Supabase project)',
            '5. Try regenerating the service_role key in Supabase and updating .env.local',
            '6. Restart your dev server after updating .env.local',
          ],
        }, { status: 500 }));
      }
    } catch (restError: any) {
      console.error('[TEST SERVICE KEY] REST API test failed:', restError);
    }
    
    console.log('[TEST SERVICE KEY] Calling getSupabaseAdmin()...');
    const supabaseAdmin = getSupabaseAdmin();
    console.log('[TEST SERVICE KEY] Admin client created, testing query...');
    
    // Test a simple query
    console.log('[TEST SERVICE KEY] Testing query on users table...');
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('id')
      .limit(1);
    
    if (error) {
      console.error('[TEST SERVICE KEY] Query error:', error);
      console.error('[TEST SERVICE KEY] Full error object:', JSON.stringify(error, null, 2));
      
      // Check if it's an RLS issue vs API key issue
      const isRLSError = error.code === 'PGRST301' || error.message?.includes('RLS');
      const isKeyError = error.message?.includes('API key') || error.message?.includes('Invalid');
      
      return addSecurityHeaders(NextResponse.json({
        success: false,
        error: 'Service role key test failed',
        details: {
          message: error.message,
          code: error.code,
          hint: error.hint,
          details: error.details,
          isRLSError,
          isKeyError,
        },
        troubleshooting: isKeyError ? [
          '1. Go to your Supabase Dashboard → Settings → API',
          '2. Verify you are copying the "service_role" key (NOT the "anon" key)',
          '3. Ensure the key starts with "eyJ" and is ~220 characters long',
          '4. Make sure there are no extra spaces or quotes in your .env.local file',
          '5. Verify the key matches the project URL (same Supabase project)',
          '6. Try regenerating the service_role key in Supabase and updating .env.local',
          '7. Restart your dev server after updating .env.local',
        ] : [],
      }, { status: 500 }));
    }
    
    return addSecurityHeaders(NextResponse.json({
      success: true,
      message: 'Service role key is working!',
      data: data || [],
    }));
  } catch (error: any) {
    console.error('[TEST SERVICE KEY] Error:', error);
    return addSecurityHeaders(NextResponse.json({
      success: false,
      error: 'Failed to test service role key',
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    }, { status: 500 }));
  }
}

