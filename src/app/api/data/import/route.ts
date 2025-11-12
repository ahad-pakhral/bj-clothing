import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import JSZip from 'jszip';
import { withAdmin } from '@/lib/auth-middleware';
import { apiRateLimit } from '@/lib/rate-limit';
import { requireCSRF } from '@/lib/csrf';
import { validateZipFile } from '@/lib/file-security';
import { addSecurityHeaders } from '@/lib/security-headers';
import { importDataToSupabase } from '@/lib/supabase-export-import';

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
      const formData = await request.formData();
      const file = formData.get('dataZip') as File;
      
      if (!file) {
        return NextResponse.json(
          { success: false, error: 'No file provided' },
          { status: 400 }
        );
      }

      if (!file.name.endsWith('.zip')) {
        return NextResponse.json(
          { success: false, error: 'File must be a ZIP archive' },
          { status: 400 }
        );
      }

      // Validate ZIP file
      const zipValidation = validateZipFile(file);
      if (!zipValidation.valid) {
        return NextResponse.json(
          { success: false, error: zipValidation.error || 'Invalid ZIP file' },
          { status: 400 }
        );
      }

      // Convert File to Buffer
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // Extract ZIP using jszip
      let zip: JSZip;
      try {
        zip = await JSZip.loadAsync(buffer);
      } catch (error) {
        return NextResponse.json(
          { success: false, error: 'Invalid or corrupted ZIP file' },
          { status: 400 }
        );
      }

      // Extract JSON files from ZIP and parse them
      const data: {
        users?: any[];
        categories?: any[];
        collections?: any[];
        drops?: any[];
        products?: any[];
        orders?: any[];
        coupons?: any[];
        faqs?: any[];
        reviews?: any[];
        settings?: any;
      } = {};
      
      for (const [filename, fileEntry] of Object.entries(zip.files)) {
        // Only process JSON files at root level (prevent path traversal)
        const sanitizedFilename = path.basename(filename);
        if (sanitizedFilename.endsWith('.json') && !filename.includes('/') && !filename.includes('\\')) {
          try {
            const content = await fileEntry.async('string');
            const parsed = JSON.parse(content);
            
            // Map filenames to data keys
            const filenameWithoutExt = sanitizedFilename.replace('.json', '');
            if (filenameWithoutExt === 'users') {
              data.users = Array.isArray(parsed) ? parsed : [];
            } else if (filenameWithoutExt === 'categories') {
              data.categories = Array.isArray(parsed) ? parsed : [];
            } else if (filenameWithoutExt === 'collections') {
              data.collections = Array.isArray(parsed) ? parsed : [];
            } else if (filenameWithoutExt === 'drops') {
              data.drops = Array.isArray(parsed) ? parsed : [];
            } else if (filenameWithoutExt === 'products') {
              data.products = Array.isArray(parsed) ? parsed : [];
            } else if (filenameWithoutExt === 'orders') {
              data.orders = Array.isArray(parsed) ? parsed : [];
            } else if (filenameWithoutExt === 'coupons') {
              data.coupons = Array.isArray(parsed) ? parsed : [];
            } else if (filenameWithoutExt === 'faqs') {
              data.faqs = Array.isArray(parsed) ? parsed : [];
            } else if (filenameWithoutExt === 'reviews') {
              data.reviews = Array.isArray(parsed) ? parsed : [];
            } else if (filenameWithoutExt === 'settings') {
              data.settings = parsed;
            }
          } catch (error) {
            console.error(`Invalid JSON in ${sanitizedFilename}:`, error);
            // Skip invalid JSON files
          }
        }
      }
      
      // Check if we have any data to import
      const hasData = Object.keys(data).length > 0 && (
        (data.users && data.users.length > 0) ||
        (data.categories && data.categories.length > 0) ||
        (data.collections && data.collections.length > 0) ||
        (data.drops && data.drops.length > 0) ||
        (data.products && data.products.length > 0) ||
        (data.orders && data.orders.length > 0) ||
        (data.coupons && data.coupons.length > 0) ||
        (data.faqs && data.faqs.length > 0) ||
        (data.reviews && data.reviews.length > 0) ||
        data.settings
      );
      
      if (!hasData) {
        return NextResponse.json(
          { success: false, error: 'No valid data found in the ZIP archive' },
          { status: 400 }
        );
      }

      // Import data to Supabase
      const results = await importDataToSupabase(data);

      // Format response
      const importedCounts: Record<string, number> = {};
      const errors: string[] = [];
      
      for (const [table, result] of Object.entries(results)) {
        importedCounts[table] = result.imported;
        if (result.errors.length > 0) {
          errors.push(...result.errors.map(e => `${table}: ${e}`));
        }
      }

      const totalImported = Object.values(importedCounts).reduce((sum, count) => sum + count, 0);

      const response = NextResponse.json({
        success: true,
        message: `Successfully imported ${totalImported} record(s) from ${Object.keys(importedCounts).length} table(s)`,
        importedCounts,
        errors: errors.length > 0 ? errors : undefined,
      });
      return addSecurityHeaders(response);
    } catch (error) {
      console.error('Data import error:', error);
      const response = NextResponse.json(
        { 
          success: false,
          error: 'Failed to import data',
          details: (error as Error).message 
        },
        { status: 500 }
      );
      return addSecurityHeaders(response);
    }
  });

  return handler(request);
}

