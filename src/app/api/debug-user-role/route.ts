import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabase';
import { addSecurityHeaders } from '@/lib/security-headers';

/**
 * Debug endpoint to check user role from database
 * GET /api/debug-user-role?email=alik123kh@gmail.com
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email');
    
    if (!email) {
      return addSecurityHeaders(NextResponse.json(
        { error: 'Email parameter required. Use: ?email=user@example.com' },
        { status: 400 }
      ));
    }
    
    const supabase = getSupabaseServer();
    const { data, error } = await supabase
      .from('users')
      .select('id, email, display_name, role, created_at, updated_at')
      .eq('email', email)
      .single();
    
    if (error || !data) {
      return addSecurityHeaders(NextResponse.json({
        found: false,
        error: error?.message || 'User not found',
        email,
      }, { status: 404 }));
    }
    
    return addSecurityHeaders(NextResponse.json({
      found: true,
      user: {
        id: data.id,
        email: data.email,
        displayName: data.display_name,
        role: data.role,
        roleLowercase: data.role?.toLowerCase(),
        isAdmin: data.role === 'admin' || data.role === 'super_admin',
        isSuperAdmin: data.role === 'super_admin',
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
    }));
  } catch (error) {
    console.error('Debug user role error:', error);
    return addSecurityHeaders(NextResponse.json(
      { error: 'Internal server error', details: (error as Error).message },
      { status: 500 }
    ));
  }
}

