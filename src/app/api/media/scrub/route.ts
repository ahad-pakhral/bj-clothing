import { NextRequest, NextResponse } from 'next/server';
import { scrubAllMissingImages } from '@/services/productService';
import { withAdmin } from '@/lib/auth-middleware';
import { apiRateLimit } from '@/lib/rate-limit';
import { requireCSRF } from '@/lib/csrf';
import { addSecurityHeaders } from '@/lib/security-headers';

/**
 * @route POST /api/media/scrub
 * @description Scans all data files and removes references to non-existent images
 */
export async function POST(request: NextRequest) {
  // Rate limiting
  const rateLimitResponse = apiRateLimit(request);
  if (rateLimitResponse) {
    return addSecurityHeaders(rateLimitResponse);
  }

  // CSRF protection
  const csrfCheck = requireCSRF(request);
  if (!csrfCheck.valid) {
    return addSecurityHeaders(NextResponse.json(
      { success: false, error: csrfCheck.error || 'CSRF validation failed' },
      { status: 403 }
    ));
  }

  // Admin authentication
  const handler = withAdmin(async (req, user) => {
    try {
      const result = await scrubAllMissingImages();
      const response = NextResponse.json({ 
        success: true, 
        removed: result.removed,
        details: result.details,
        message: `Scrubbed ${result.removed} missing image reference(s).` 
      });
      return addSecurityHeaders(response);
    } catch (error: any) {
      console.error('Error scrubbing missing images:', error);
      const response = NextResponse.json({ 
        success: false, 
        error: error.message || 'Failed to scrub missing images.' 
      }, { status: 500 });
      return addSecurityHeaders(response);
    }
  });

  return handler(request);
}

