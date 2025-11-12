import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, getTokenFromRequest, JWTPayload } from './jwt';
import { getUserData } from '@/services/userDataService';

export interface AuthenticatedRequest extends NextRequest {
  user?: JWTPayload;
}

/**
 * Middleware to verify authentication and extract user info
 * Returns user data with role from database (not JWT token) to ensure fresh role checks
 */
export async function verifyAuth(request: NextRequest): Promise<{ user: JWTPayload | null; error: string | null }> {
  const token = getTokenFromRequest(request);
  
  if (!token) {
    console.log('[AUTH] verifyAuth: No token provided');
    return { user: null, error: 'No authentication token provided' };
  }

  const payload = verifyToken(token);
  if (!payload) {
    console.log('[AUTH] verifyAuth: Token verification failed');
    return { user: null, error: 'Invalid or expired token' };
  }

  console.log('[AUTH] verifyAuth: Token payload:', { userId: payload.userId, role: payload.role });

  // Verify user still exists in database and get fresh role
  const dbUser = await getUserData(payload.userId);
  if (!dbUser) {
    console.log('[AUTH] verifyAuth: User not found in database:', payload.userId);
    return { user: null, error: 'User not found' };
  }

  console.log('[AUTH] verifyAuth: Database user role:', dbUser.role);

  // Return user data with role from database (not JWT token)
  // This ensures role changes take effect immediately without requiring re-login
  // Normalize role to lowercase for consistent comparison
  const dbRole = (dbUser.role || payload.role || 'user').toLowerCase().trim() as 'user' | 'admin' | 'super_admin';
  
  console.log('[AUTH] verifyAuth: Final role after normalization:', dbRole);
  
  return { 
    user: { 
      ...payload, 
      role: dbRole
    }, 
    error: null 
  };
}

/**
 * Middleware to verify admin access (includes super_admin)
 */
export async function verifyAdmin(request: NextRequest): Promise<boolean> {
  const { user, error } = await verifyAuth(request);
  
  if (error || !user) {
    console.log('[AUTH] verifyAdmin: No user or error:', error);
    return false;
  }

  const role = (user.role || '').toLowerCase().trim();
  const isAdmin = role === 'admin' || role === 'super_admin';
  console.log('[AUTH] verifyAdmin: User role from token:', user.role, 'normalized:', role, 'isAdmin:', isAdmin);
  if (!isAdmin) {
    console.log('[AUTH] verifyAdmin: Access denied. Expected admin or super_admin, got:', role);
  }
  return isAdmin;
}

/**
 * Middleware to verify super_admin access
 */
export async function verifySuperAdmin(request: NextRequest): Promise<boolean> {
  const { user, error } = await verifyAuth(request);
  
  if (error || !user) {
    console.log('[AUTH] verifySuperAdmin: No user or error:', error);
    return false;
  }

  const role = (user.role || '').toLowerCase();
  const isSuperAdmin = role === 'super_admin';
  console.log('[AUTH] verifySuperAdmin: User role:', user.role, 'normalized:', role, 'isSuperAdmin:', isSuperAdmin);
  return isSuperAdmin;
}

/**
 * Wrapper for authenticated API routes
 */
export function withAuth(handler: (request: NextRequest, user: JWTPayload) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    const { user, error } = await verifyAuth(request);
    
    if (error || !user) {
      return NextResponse.json(
        { success: false, error: error || 'Unauthorized' },
        { status: 401 }
      );
    }

    return handler(request, user);
  };
}

/**
 * Wrapper for admin-only API routes (includes super_admin)
 */
export function withAdmin(handler: (request: NextRequest, user: JWTPayload) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    try {
      const isAdmin = await verifyAdmin(request);
      
      if (!isAdmin) {
        return NextResponse.json(
          { success: false, error: 'Forbidden: Admin access required' },
          { status: 403 }
        );
      }

      const { user, error: authError } = await verifyAuth(request);
      if (authError || !user) {
        return NextResponse.json(
          { success: false, error: authError || 'Unauthorized' },
          { status: 401 }
        );
      }

      return await handler(request, user);
    } catch (error) {
      console.error('[AUTH] Error in withAdmin wrapper:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      return NextResponse.json(
        { success: false, error: 'Internal server error', details: errorMessage },
        { status: 500 }
      );
    }
  };
}

/**
 * Wrapper for super_admin-only API routes
 */
export function withSuperAdmin(handler: (request: NextRequest, user: JWTPayload) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    const isSuperAdmin = await verifySuperAdmin(request);
    
    if (!isSuperAdmin) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Super Admin access required' },
        { status: 403 }
      );
    }

    const { user } = await verifyAuth(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    return handler(request, user);
  };
}

