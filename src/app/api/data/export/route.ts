import { NextRequest, NextResponse } from 'next/server';
import JSZip from 'jszip';
import { withAdmin } from '@/lib/auth-middleware';
import { apiRateLimit } from '@/lib/rate-limit';
import { addSecurityHeaders } from '@/lib/security-headers';
import { exportAllDataFromSupabase } from '@/lib/supabase-export-import';

export async function GET(request: NextRequest) {
  // Rate limiting
  const rateLimitResponse = apiRateLimit(request);
  if (rateLimitResponse) {
    return addSecurityHeaders(rateLimitResponse);
  }

  // Admin authentication
  const handler = withAdmin(async (req, user) => {
    try {
      console.log('[EXPORT API] Starting export for user:', user.userId);
      // Export all data from Supabase
      const data = await exportAllDataFromSupabase();
      console.log('[EXPORT API] Data exported successfully, creating ZIP...');
      
      // Create ZIP using jszip
      const zip = new JSZip();

      // Add all data as JSON files (matching the old structure)
      if (data.users && data.users.length > 0) {
        zip.file('users.json', JSON.stringify(data.users, null, 2));
      }
      if (data.categories && data.categories.length > 0) {
        zip.file('categories.json', JSON.stringify(data.categories, null, 2));
      }
      if (data.collections && data.collections.length > 0) {
        zip.file('collections.json', JSON.stringify(data.collections, null, 2));
      }
      if (data.drops && data.drops.length > 0) {
        zip.file('drops.json', JSON.stringify(data.drops, null, 2));
      }
      if (data.products && data.products.length > 0) {
        zip.file('products.json', JSON.stringify(data.products, null, 2));
      }
      if (data.orders && data.orders.length > 0) {
        zip.file('orders.json', JSON.stringify(data.orders, null, 2));
      }
      if (data.coupons && data.coupons.length > 0) {
        zip.file('coupons.json', JSON.stringify(data.coupons, null, 2));
      }
      if (data.faqs && data.faqs.length > 0) {
        zip.file('faqs.json', JSON.stringify(data.faqs, null, 2));
      }
      if (data.reviews && data.reviews.length > 0) {
        zip.file('reviews.json', JSON.stringify(data.reviews, null, 2));
      }
      if (data.settings) {
        zip.file('settings.json', JSON.stringify(data.settings, null, 2));
      }

      // Check if we have any files in the ZIP
      const fileCount = Object.keys(zip.files).length;
      if (fileCount === 0) {
        return addSecurityHeaders(NextResponse.json(
          { error: 'No data available to export' },
          { status: 404 }
        ));
      }

      console.log(`[EXPORT] Generated ZIP with ${fileCount} files`);
      
      // Generate ZIP buffer
      const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
      const zipFileName = `store-data-${new Date().toISOString().split('T')[0]}.zip`;

      // Return the zip file
      const response = new NextResponse(zipBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'application/zip',
          'Content-Disposition': `attachment; filename="${zipFileName}"`,
          'Content-Length': zipBuffer.length.toString(),
        },
      });
      return addSecurityHeaders(response);
    } catch (error) {
      console.error('Data export error:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;
      console.error('Full error details:', { errorMessage, errorStack, error });
      
      const response = NextResponse.json(
        { 
          error: 'Failed to export data', 
          details: errorMessage,
          ...(process.env.NODE_ENV === 'development' && { stack: errorStack })
        },
        { status: 500 }
      );
      return addSecurityHeaders(response);
    }
  });

  return handler(request);
}

