import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

export async function GET(request: Request, { params }: { params: { slug: string[] } }) {
  try {
    // Extract the theme name and file path from the URL
    const [themeName, ...filePathParts] = params.slug;
    const fileName = filePathParts.join('/');
    
    // Security check: ensure we're only serving from the themes directory
    if (!themeName || !fileName) {
      return new NextResponse('Bad Request', { status: 400 });
    }
    
    // Special case for glass effects JS file
    if (themeName === 'glass' && fileName === 'glassEffects.js') {
      const libFilePath = path.join(process.cwd(), 'src', 'app', 'lib', 'glassEffects.js');
      try {
        await fs.access(libFilePath);
        const fileContent = await fs.readFile(libFilePath, 'utf8');
        return new NextResponse(fileContent, {
          headers: {
            'Content-Type': 'application/javascript',
          },
        });
      } catch {
        return new NextResponse('Not Found', { status: 404 });
      }
    }
    
    // Construct the file path for theme files
    const filePath = path.join(process.cwd(), 'src', 'app', 'themes', themeName, fileName);
    
    // Security check: ensure the file is within the themes directory
    const themesDir = path.join(process.cwd(), 'src', 'app', 'themes');
    if (!filePath.startsWith(themesDir)) {
      return new NextResponse('Forbidden', { status: 403 });
    }
    
    // Check if file exists
    try {
      await fs.access(filePath);
    } catch {
      return new NextResponse('Not Found', { status: 404 });
    }
    
    // Read and serve the file
    const fileContent = await fs.readFile(filePath, 'utf8');
    
    // Set appropriate content type based on file extension
    const extension = path.extname(fileName).toLowerCase();
    let contentType = 'text/plain';
    
    switch (extension) {
      case '.css':
        contentType = 'text/css';
        break;
      case '.js':
        contentType = 'application/javascript';
        break;
      case '.json':
        contentType = 'application/json';
        break;
    }
    
    return new NextResponse(fileContent, {
      headers: {
        'Content-Type': contentType,
      },
    });
  } catch (error) {
    console.error('Error serving theme file:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}

export const dynamic = 'force-static';