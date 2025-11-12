# Media Gallery Management

This project excludes media files from Git to keep the repository lightweight and prevent large binary files from bloating the repository.

## How it works

- The `public/media/` directory is added to `.gitignore`
- Media files can be exported/imported as ZIP files through the admin panel
- The system uses built-in OS commands for ZIP operations (no external dependencies required)

## Usage

### Exporting Media Gallery

1. Go to Admin Panel → Data Management
2. Click "Export Media Gallery"
3. A ZIP file will be downloaded containing all media files

### Importing Media Gallery

1. Go to Admin Panel → Data Management  
2. Click "Import Media Gallery"
3. Select a ZIP file containing media files
4. The existing media directory will be replaced with the imported files
5. The page will refresh to reflect changes

## Setup for New Environments

When setting up the project in a new environment:

1. Clone the repository (media files won't be included)
2. Import the media gallery ZIP file through the admin panel
3. The media files will be extracted to `public/media/`

## Technical Details

### Export Process
- Uses PowerShell `Compress-Archive` on Windows
- Uses `zip` command on Unix-like systems
- Creates a timestamped ZIP file for download

### Import Process  
- Uses PowerShell `Expand-Archive` on Windows
- Uses `unzip` command on Unix-like systems
- Replaces entire media directory contents
- Automatically updates the media manifest

## File Structure

```
public/
├── media/           # Media files (excluded from Git)
│   ├── image1.jpg
│   ├── image2.png
│   └── ...
└── ...

src/
├── app/
│   └── api/
│       └── media/
│           ├── export/
│           │   └── route.ts    # Export API endpoint
│           └── import/
│               └── route.ts    # Import API endpoint
└── components/
    └── admin/
        └── DataManager.tsx     # UI for media management
```

## Benefits

1. **Lightweight Repository**: Media files don't bloat the Git repository
2. **Easy Backup**: Export media as ZIP for backup purposes
3. **Environment Transfer**: Easily move media between development/production
4. **Version Control**: Code changes aren't mixed with binary file changes
5. **Collaboration**: Team members can work without large media files in Git

## Security Notes

- Media import replaces ALL existing media files
- Always backup before importing new media
- ZIP files are temporarily stored and automatically cleaned up
- Only admin users can access import/export functionality