import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { getUserByEmail } from '@/services/userDataService';
import { generateToken } from '@/lib/jwt';
import { authRateLimit } from '@/lib/rate-limit';
import { generateCSRFToken } from '@/lib/csrf';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export async function POST(request: NextRequest) {
  // Rate limiting
  const rateLimitResponse = authRateLimit(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const body = await request.json();
    
    // Input validation
    const validationResult = loginSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      );
    }

    const { email, password } = validationResult.data;

    // Find user
    const user = await getUserByEmail(email);
    if (!user) {
      // Don't reveal if user exists (security best practice)
      return NextResponse.json(
        { success: false, error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Check password
    if (!user.passwordHash) {
      // User exists but has no password (legacy account)
      return NextResponse.json(
        { success: false, error: 'Account setup incomplete. Please reset your password.' },
        { status: 401 }
      );
    }

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email || '',
      role: user.role || 'user',
    });

    // Generate CSRF token tied to the user
    const csrfToken = generateCSRFToken(user.id);

    return NextResponse.json({
      success: true,
      token,
      csrfToken,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

