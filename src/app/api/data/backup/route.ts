import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { withAdmin } from '@/lib/auth-middleware';
import { apiRateLimit } from '@/lib/rate-limit';
import { requireCSRF } from '@/lib/csrf';
import { addSecurityHeaders } from '@/lib/security-headers';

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
    const dataDir = path.join(process.cwd(), 'src', 'data');
    
    // Check if data directory exists
    if (!fs.existsSync(dataDir)) {
      return NextResponse.json(
        { success: false, error: 'Data directory not found' },
        { status: 404 }
      );
    }

    // List all JSON files in data directory
    const files = fs.readdirSync(dataDir).filter(file => file.endsWith('.json'));
    
    if (files.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No data files found' },
        { status: 404 }
      );
    }

    // Create _backups directory
    const backupsDir = path.join(process.cwd(), '_backups');
    if (!fs.existsSync(backupsDir)) {
      fs.mkdirSync(backupsDir, { recursive: true });
    }

    // Create timestamped backup directory
    const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
    const backupDir = path.join(backupsDir, `backup-${timestamp}`);
    fs.mkdirSync(backupDir, { recursive: true });

    // Copy all JSON files to backup directory
    const backedUpFiles: string[] = [];
    for (const file of files) {
      const sourcePath = path.join(dataDir, file);
      const destPath = path.join(backupDir, file);
      fs.copyFileSync(sourcePath, destPath);
      backedUpFiles.push(file);
    }

    // Create a metadata file with backup information
    const metadata = {
      timestamp: new Date().toISOString(),
      files: backedUpFiles,
      fileCount: backedUpFiles.length,
    };
    fs.writeFileSync(
      path.join(backupDir, '_backup-info.json'),
      JSON.stringify(metadata, null, 2)
    );

    const response = NextResponse.json({
      success: true,
      message: `Backup created successfully with ${backedUpFiles.length} files`,
      backupPath: backupDir,
      timestamp,
      files: backedUpFiles,
    });
    return addSecurityHeaders(response);
  } catch (error) {
    console.error('Backup creation error:', error);
    const response = NextResponse.json(
      { 
        success: false,
        error: 'Failed to create backup',
        details: (error as Error).message 
      },
      { status: 500 }
    );
    return addSecurityHeaders(response);
  }
  });

  return handler(request);
}

