import jwt from 'jsonwebtoken';
import { getTokenFromRequest, verifyToken } from './jwt';

const CSRF_SECRET = process.env.CSRF_SECRET || process.env.JWT_SECRET || 'your-csrf-secret-key-change-this-in-production';
const CSRF_TOKEN_EXPIRY = '1h'; // 1 hour

interface CSRFTokenPayload {
  userId: string;
  type: 'csrf';
  iat?: number;
  exp?: number;
}

/**
 * Generate a CSRF token tied to the user's JWT token
 * This ensures the CSRF token is linked to the authenticated user
 */
export function generateCSRFToken(userId: string): string {
  return jwt.sign(
    { userId, type: 'csrf' },
    CSRF_SECRET,
    { expiresIn: CSRF_TOKEN_EXPIRY }
  );
}

/**
 * Verify a CSRF token
 * The token must be valid and belong to the same user as the JWT token
 */
export function verifyCSRFToken(csrfToken: string, userId: string): boolean {
  try {
    const decoded = jwt.verify(csrfToken, CSRF_SECRET) as CSRFTokenPayload;
    
    // Verify it's a CSRF token
    if (decoded.type !== 'csrf') {
      return false;
    }
    
    // Verify it belongs to the same user
    if (decoded.userId !== userId) {
      return false;
    }
    
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Get session ID from request (deprecated - kept for backward compatibility)
 * @deprecated Use JWT-based CSRF tokens instead
 */
export function getSessionId(request: any): string {
  // This is no longer used, but kept for compatibility
  return 'legacy';
}

export function requireCSRF(request: Request | any): { valid: boolean; error?: string } {
  // Only require CSRF for state-changing methods
  const method = request.method;
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return { valid: true };
  }
  
  // Get the JWT token from the request
  const authToken = getTokenFromRequest(request);
  if (!authToken) {
    return { valid: false, error: 'Authentication token required for CSRF validation' };
  }
  
  // Verify the JWT token and get the user ID
  const payload = verifyToken(authToken);
  if (!payload) {
    return { valid: false, error: 'Invalid authentication token' };
  }
  
  // Get the CSRF token from headers
  const csrfToken = request.headers.get('x-csrf-token') || request.headers.get('csrf-token');
  
  if (!csrfToken) {
    return { valid: false, error: 'CSRF token missing' };
  }
  
  // Verify the CSRF token belongs to the same user
  if (!verifyCSRFToken(csrfToken, payload.userId)) {
    console.log('[CSRF] Token verification failed. UserId from JWT:', payload.userId);
    return { valid: false, error: 'Invalid CSRF token' };
  }
  
  return { valid: true };
}

