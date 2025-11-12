
import { NextRequest, NextResponse } from 'next/server';
import { writeFile, unlink, readdir, stat } from 'fs/promises';
import path from 'path';
import { statSync } from 'fs';
import { scrubImageReferences, scrubAllMissingImages } from '@/services/productService';
import { withAdmin } from '@/lib/auth-middleware';
import { uploadRateLimit, apiRateLimit } from '@/lib/rate-limit';
import { requireCSRF } from '@/lib/csrf';
import { validateFile } from '@/lib/file-security';
import { addSecurityHeaders } from '@/lib/security-headers';
import { z } from 'zod';

const MEDIA_DIR = path.join(process.cwd(), 'public', 'media');

// Ensure media directory exists
const ensureMediaDirExists = () => {
  try {
    statSync(MEDIA_DIR);
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      require('fs').mkdirSync(MEDIA_DIR, { recursive: true });
    }
  }
};
ensureMediaDirExists();


/**
 * @route POST /api/media
 * @description Handles file uploads to the public/media directory. Can handle multiple files.
 */
export async function POST(request: NextRequest) {
  // Rate limiting
  const rateLimitResponse = uploadRateLimit(request);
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
    const data = await req.formData();
    const files: File[] = data.getAll('files') as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ success: false, error: 'No files provided.' }, { status: 400 });
    }

    // Limit number of files per request
    if (files.length > 20) {
      return NextResponse.json({ success: false, error: 'Too many files. Maximum 20 files per request.' }, { status: 400 });
    }
    
    const results = [];
    
    for (const file of files) {
      // Validate file
      const validation = validateFile(file);
      if (!validation.valid) {
        results.push({ success: false, filename: file.name, error: validation.error || 'File validation failed' });
        continue;
      }

      const sanitizedFilename = validation.sanitizedFilename || path.basename(file.name);
      const filePath = path.join(MEDIA_DIR, sanitizedFilename);
      
      try {
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        
        // Double-check file size
        if (buffer.length > 10 * 1024 * 1024) {
          results.push({ success: false, filename: file.name, error: 'File exceeds maximum size of 10MB' });
          continue;
        }
        
        await writeFile(filePath, buffer);
        results.push({ success: true, filename: sanitizedFilename, path: `/media/${sanitizedFilename}` });
      } catch (error) {
        console.error(`Error saving file ${sanitizedFilename}:`, error);
        results.push({ success: false, filename: file.name, error: 'Failed to save file.' });
      }
    }

    const allSucceeded = results.every(r => r.success);
    const response = NextResponse.json(
      { 
        success: allSucceeded, 
        message: allSucceeded ? 'All files uploaded successfully.' : 'Some files failed to upload.',
        results 
      }, 
      { status: allSucceeded ? 200 : 207 }
    );
    return addSecurityHeaders(response);
  });

  return handler(request);
}

/**
 * @route DELETE /api/media
 * @description Deletes a file from the public/media directory.
 */
export async function DELETE(request: NextRequest) {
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
    // Input validation
    let body;
    try {
      body = await req.json();
    } catch (error) {
      return NextResponse.json({ success: false, error: 'Invalid JSON in request body.' }, { status: 400 });
    }

    const deleteSchema = z.object({
      filename: z.string().min(1, 'Filename is required'),
    });

    const validationResult = deleteSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      );
    }

    const { filename } = validationResult.data;

    // Sanitize filename - prevent path traversal
    const sanitizedFilename = path.basename(filename);
    if (!sanitizedFilename || sanitizedFilename.includes('..') || sanitizedFilename.includes('/') || sanitizedFilename.includes('\\')) {
      return NextResponse.json({ success: false, error: 'Invalid filename format.' }, { status: 400 });
    }
    
    const filePath = path.join(MEDIA_DIR, sanitizedFilename);

    try {
      // Verify file exists before deleting
      await stat(filePath);
      await unlink(filePath);
      console.log(`File deleted from ${filePath}`);
      
      // Scrub image references from all data files
      const imagePath = `/media/${sanitizedFilename}`;
      try {
        await scrubImageReferences(imagePath);
      } catch (scrubError) {
        console.error('Error scrubbing image references:', scrubError);
        // Don't fail the delete operation if scrubbing fails
      }

      // Run full scrub to catch any other missing images
      try {
        const scrubResult = await scrubAllMissingImages();
        if (scrubResult.removed > 0) {
          console.log(`[FS] Full scrub after deletion: Removed ${scrubResult.removed} additional missing image reference(s)`);
        }
      } catch (scrubError) {
        console.error('Error running full scrub after deletion:', scrubError);
        // Don't fail the delete operation if full scrub fails
      }

      const response = NextResponse.json({ success: true });
      return addSecurityHeaders(response);
    } catch (error: any) {
      console.error('Error deleting file:', error);
      if (error.code === 'ENOENT') {
        const response = NextResponse.json({ success: true, message: 'File not found on server, but request is considered successful.' });
        return addSecurityHeaders(response);
      }
      const response = NextResponse.json({ success: false, error: 'Failed to delete file.' }, { status: 500 });
      return addSecurityHeaders(response);
    }
  });

  return handler(request);
}


/**
 * @route GET /api/media
 * @description Lists all files in the public/media directory.
 */
export async function GET(request: NextRequest) {
  // Rate limiting
  const rateLimitResponse = apiRateLimit(request);
  if (rateLimitResponse) {
    return addSecurityHeaders(rateLimitResponse);
  }

  // Admin authentication
  const handler = withAdmin(async (req, user) => {
    try {
      const files = await readdir(MEDIA_DIR);
      
      // Filter for image files and verify they actually exist
      const imageFiles: string[] = [];
      for (const file of files) {
        // Sanitize filename to prevent path traversal
        const sanitized = path.basename(file);
        if (/\.(jpg|jpeg|png|gif|webp|svg)$/i.test(sanitized)) {
          const filePath = path.join(MEDIA_DIR, sanitized);
          try {
            // Verify file exists and is actually a file (not a directory)
            const stats = await stat(filePath);
            if (stats.isFile()) {
              imageFiles.push(`/media/${sanitized}`);
            }
          } catch (statError) {
            // File doesn't exist, skip it
            console.log(`Skipping non-existent file: ${sanitized}`);
          }
        }
      }
      
      imageFiles.sort();
          
      // Prevent caching to ensure fresh data after deletions
      const response = NextResponse.json({ success: true, files: imageFiles }, {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        }
      });
      return addSecurityHeaders(response);
    } catch (error) {
      console.error('Error reading media directory:', error);
      const response = NextResponse.json({ success: false, error: 'Failed to read media directory.' }, { status: 500 });
      return addSecurityHeaders(response);
    }
  });

  return handler(request);
}
