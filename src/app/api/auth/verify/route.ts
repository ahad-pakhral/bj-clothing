import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth-middleware';
import { generateCSRFToken } from '@/lib/csrf';

export async function GET(request: NextRequest) {
  const { user, error } = await verifyAuth(request);
  
  if (error || !user) {
    return NextResponse.json(
      { success: false, authenticated: false, error: error || 'Unauthorized' },
      { status: 401 }
    );
  }

  // Generate new CSRF token tied to the user
  const csrfToken = generateCSRFToken(user.userId);

  return NextResponse.json({
    success: true,
    authenticated: true,
    user: {
      id: user.userId,
      email: user.email,
      role: user.role,
    },
    csrfToken,
  });
}

