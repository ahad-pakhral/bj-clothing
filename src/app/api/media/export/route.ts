import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function GET(request: NextRequest) {
  try {
    const mediaPath = path.join(process.cwd(), 'public', 'media');
    
    // Check if media directory exists
    if (!fs.existsSync(mediaPath)) {
      return NextResponse.json(
        { error: 'Media directory not found' },
        { status: 404 }
      );
    }

    // Create temp directory
    const tempDir = path.join(process.cwd(), 'temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const zipFileName = `media-gallery-${new Date().toISOString().split('T')[0]}.zip`;
    const zipPath = path.join(tempDir, zipFileName);

    // Create zip using system command (works on most systems)
    const isWindows = process.platform === 'win32';
    let command: string;
    
    if (isWindows) {
      // Use PowerShell on Windows
      command = `powershell.exe -Command "Compress-Archive -Path '${mediaPath}\*' -DestinationPath '${zipPath}' -Force"`;
    } else {
      // Use zip command on Unix-like systems
      command = `cd '${mediaPath}' && zip -r '${zipPath}' .`;
    }

    await execAsync(command);

    // Read the zip file
    const zipBuffer = fs.readFileSync(zipPath);

    // Clean up temp file
    fs.unlinkSync(zipPath);

    // Return the zip file
    return new NextResponse(zipBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${zipFileName}"`,
        'Content-Length': zipBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('Media export error:', error);
    return NextResponse.json(
      { error: 'Failed to export media gallery' },
      { status: 500 }
    );
  }
}