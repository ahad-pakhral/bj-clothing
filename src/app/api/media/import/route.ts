import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { promises as fsPromises } from 'fs';
import JSZip from 'jszip';
import { exec } from 'child_process';
import { promisify } from 'util';
import { withAdmin } from '@/lib/auth-middleware';
import { uploadRateLimit } from '@/lib/rate-limit';
import { requireCSRF } from '@/lib/csrf';
import { validateZipFile, validateFile } from '@/lib/file-security';
import { addSecurityHeaders } from '@/lib/security-headers';

const execAsync = promisify(exec);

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
  try {
    const formData = await req.formData();
    const file = formData.get('mediaZip') as File;
    
    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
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

    // Extract ZIP using jszip (no command injection risk)
    let zip: JSZip;
    try {
      zip = await JSZip.loadAsync(buffer);
    } catch (error) {
      return NextResponse.json(
        { success: false, error: 'Invalid or corrupted ZIP file' },
        { status: 400 }
      );
    }

    // Clear existing media directory
    const mediaPath = path.join(process.cwd(), 'public', 'media');
    if (fs.existsSync(mediaPath)) {
      await fsPromises.rm(mediaPath, { recursive: true, force: true });
    }
    await fsPromises.mkdir(mediaPath, { recursive: true });

    // Extract and validate image files
    let extractedCount = 0;
    for (const [filename, zipFile] of Object.entries(zip.files)) {
      // Only extract image files at root level (prevent path traversal)
      const sanitizedFilename = path.basename(filename);
      if (!zipFile.dir && /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(sanitizedFilename)) {
        // Prevent path traversal
        if (filename.includes('/') || filename.includes('\\') || filename.includes('..')) {
          console.warn(`Skipping file with suspicious path: ${filename}`);
          continue;
        }
        
        try {
          const fileBuffer = await zipFile.async('nodebuffer');
          
          // Validate file size
          if (fileBuffer.length > 10 * 1024 * 1024) {
            console.warn(`Skipping file ${sanitizedFilename}: exceeds 10MB limit`);
            continue;
          }
          
          if (fileBuffer.length === 0) {
            console.warn(`Skipping empty file: ${sanitizedFilename}`);
            continue;
          }
          
          const destPath = path.join(mediaPath, sanitizedFilename);
          await fsPromises.writeFile(destPath, fileBuffer);
          extractedCount++;
        } catch (error) {
          console.error(`Error extracting ${sanitizedFilename}:`, error);
          // Continue with other files
        }
      }
    }

    if (extractedCount === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid image files found in ZIP archive' },
        { status: 400 }
      );
    }

    // Update media manifest (this is safe - no user input)
    const generateManifestScript = path.join(process.cwd(), 'scripts', 'generate-media-manifest.js');
    if (fs.existsSync(generateManifestScript)) {
      try {
        await execAsync('node scripts/generate-media-manifest.js');
      } catch (error) {
        console.error('Error generating media manifest:', error);
        // Don't fail the import if manifest generation fails
      }
    }

    const response = NextResponse.json({
      success: true,
      message: `Media gallery imported successfully. Extracted ${extractedCount} image(s).`
    });
    return addSecurityHeaders(response);

  } catch (error) {
    console.error('Media import error:', error);
    const response = NextResponse.json(
      { success: false, error: 'Failed to import media gallery' },
      { status: 500 }
    );
    return addSecurityHeaders(response);
  }
  });

  return handler(request);
}