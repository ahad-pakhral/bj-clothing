import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { getUserByEmail, setUserData } from '@/services/userDataService';
import { generateToken } from '@/lib/jwt';
import { authRateLimit } from '@/lib/rate-limit';
import { generateCSRFToken } from '@/lib/csrf';
import { z } from 'zod';

const signupSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  displayName: z.string().optional(),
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
    const validationResult = signupSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      );
    }

    const { email, password, displayName } = validationResult.data;

    // Check if user already exists
    const existingUser = await getUserByEmail(email);
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'An account with this email already exists' },
        { status: 409 }
      );
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Create user
    const newUser = await setUserData({
      email: email,
      displayName: displayName || email.split('@')[0],
      role: 'user',
      passwordHash,
    });

    // Generate JWT token
    const token = generateToken({
      userId: newUser.id,
      email: newUser.email || '',
      role: newUser.role || 'user',
    });

    // Generate CSRF token tied to the user
    const csrfToken = generateCSRFToken(newUser.id);

    return NextResponse.json({
      success: true,
      token,
      csrfToken,
      user: {
        id: newUser.id,
        email: newUser.email,
        displayName: newUser.displayName,
        role: newUser.role,
      },
    }, { status: 201 });
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

