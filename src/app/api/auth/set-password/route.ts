import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { getUserByEmail, updateUserData } from '@/services/userDataService';
import { authRateLimit } from '@/lib/rate-limit';
import { addSecurityHeaders } from '@/lib/security-headers';
import { z } from 'zod';

const setPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export async function POST(request: NextRequest) {
  // Rate limiting
  const rateLimitResponse = authRateLimit(request);
  if (rateLimitResponse) {
    return addSecurityHeaders(rateLimitResponse);
  }

  try {
    const body = await request.json();
    
    // Input validation
    const validationResult = setPasswordSchema.safeParse(body);
    if (!validationResult.success) {
      return addSecurityHeaders(NextResponse.json(
        { success: false, error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      ));
    }

    const { email, password } = validationResult.data;

    // Find user
    const user = await getUserByEmail(email);
    if (!user) {
      // Don't reveal if user exists (security best practice)
      return addSecurityHeaders(NextResponse.json(
        { success: false, error: 'Invalid email or password' },
        { status: 401 }
      ));
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update user with password hash
    await updateUserData(user.id, { passwordHash: hashedPassword });

    return addSecurityHeaders(NextResponse.json({
      success: true,
      message: 'Password set successfully. You can now log in.',
    }));
  } catch (error) {
    console.error('Set password error:', error);
    return addSecurityHeaders(NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    ));
  }
}

