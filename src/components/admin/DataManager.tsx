
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Download, Upload, ServerCrash, Archive, Image as ImageIcon, FolderOpen, Database } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';

export function DataManager() {
  const { toast } = useToast();
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isExportingMedia, setIsExportingMedia] = useState(false);
  const [isImportingMedia, setIsImportingMedia] = useState(false);
  const [isPopulating, setIsPopulating] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      // In a real app, you might have an API route for this.
      // For this local setup, we can't trigger a download directly from a server component.
      // This is a placeholder for the functionality. A real implementation would need an API route.
      const token = localStorage.getItem('bjclothing_auth_token');
      const csrfToken = localStorage.getItem('bjclothing_csrf_token');
      
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      if (csrfToken) {
        headers['X-CSRF-Token'] = csrfToken;
      }
      
      const response = await fetch('/api/data/export', {
        headers,
      });
      
      if (!response.ok) {
        let errorMessage = 'Failed to export data';
        try {
          const error = await response.json();
          errorMessage = error.details || error.error || errorMessage;
          console.error('[EXPORT] Error response:', error);
        } catch (e) {
          const text = await response.text();
          console.error('[EXPORT] Error response (text):', text);
          errorMessage = text || errorMessage;
        }
        throw new Error(errorMessage);
      }

      // Get the blob and create download link
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      
      // Get filename from Content-Disposition header or use default
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = `store-data-${new Date().toISOString().split('T')[0]}.zip`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }
      
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({ title: 'Export Successful', description: 'All store data has been downloaded as a ZIP file.' });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('[EXPORT] Export failed:', error);
      toast({ 
        title: 'Export Failed', 
        description: errorMessage, 
        variant: 'destructive',
        duration: 10000, // Show for 10 seconds so user can read the full error
      });
    } finally {
      setIsExporting(false);
    }
  };
  
  const handleBackup = async () => {
    setIsBackingUp(true);
    try {
      const token = localStorage.getItem('bjclothing_auth_token');
      const csrfToken = localStorage.getItem('bjclothing_csrf_token');
      
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      if (csrfToken) {
        headers['X-CSRF-Token'] = csrfToken;
      }
      
      const response = await fetch('/api/data/backup', {
        method: 'POST',
        headers,
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to create backup');
      }

      toast({ 
        title: 'Backup Created Successfully', 
        description: result.message || `Backup created with ${result.fileCount || 0} files in _backups folder.` 
      });
    } catch (error) {
      toast({ title: 'Backup Failed', description: (error as Error).message, variant: 'destructive' });
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleExportMedia = async () => {
    setIsExportingMedia(true);
    try {
      const token = localStorage.getItem('bjclothing_auth_token');
      const csrfToken = localStorage.getItem('bjclothing_csrf_token');
      
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      if (csrfToken) {
        headers['X-CSRF-Token'] = csrfToken;
      }
      
      const response = await fetch('/api/media/export', {
        headers,
      });
      
      if (!response.ok) {
        throw new Error('Failed to export media gallery');
      }

      // Get the blob and create download link
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `media-gallery-${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({ title: 'Media Export Successful', description: 'Media gallery has been downloaded as a ZIP file.' });
    } catch (error) {
      toast({ title: 'Media Export Failed', description: (error as Error).message, variant: 'destructive' });
    } finally {
      setIsExportingMedia(false);
    }
  };

  const handleImportMedia = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.zip')) {
      toast({ title: 'Invalid File', description: 'Please select a ZIP file.', variant: 'destructive' });
      return;
    }

    setIsImportingMedia(true);
    try {
      const token = localStorage.getItem('bjclothing_auth_token');
      const csrfToken = localStorage.getItem('bjclothing_csrf_token');
      
      const formData = new FormData();
      formData.append('mediaZip', file);

      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      if (csrfToken) {
        headers['X-CSRF-Token'] = csrfToken;
      }

      const response = await fetch('/api/media/import', {
        method: 'POST',
        headers,
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to import media gallery');
      }

      const result = await response.json();
      toast({ title: 'Media Import Successful', description: result.message });
      
      // Reload the page to reflect changes
      setTimeout(() => {
        window.location.reload();
      }, 1000);

    } catch (error) {
      toast({ title: 'Media Import Failed', description: (error as Error).message, variant: 'destructive' });
    } finally {
      setIsImportingMedia(false);
      event.target.value = ''; // Reset file input
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.zip')) {
      toast({ title: 'Invalid File', description: 'Please select a ZIP file.', variant: 'destructive' });
      return;
    }

    // Confirm before importing
    const confirmed = window.confirm(
      'WARNING: This will replace ALL your current data with the imported data. This action cannot be undone.\n\n' +
      'A backup will be created automatically before importing.\n\n' +
      'Are you sure you want to continue?'
    );

    if (!confirmed) {
      event.target.value = ''; // Reset file input
      return;
    }

    setIsImporting(true);
    try {
      const token = localStorage.getItem('bjclothing_auth_token');
      const csrfToken = localStorage.getItem('bjclothing_csrf_token');
      
      const formData = new FormData();
      formData.append('dataZip', file);

      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      if (csrfToken) {
        headers['X-CSRF-Token'] = csrfToken;
      }

      const response = await fetch('/api/data/import', {
        method: 'POST',
        headers,
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to import data');
      }

      toast({ 
        title: 'Import Successful', 
        description: result.message || `Successfully imported ${result.importedFiles?.length || 0} file(s). A backup was created before importing.` 
      });
      
      // Reload the page to reflect changes
      setTimeout(() => {
        window.location.reload();
      }, 1500);

    } catch (error) {
      toast({ title: 'Import Failed', description: (error as Error).message, variant: 'destructive' });
    } finally {
      setIsImporting(false);
      event.target.value = ''; // Reset file input
    }
  };

  const handlePopulate = async () => {
    // Confirm before populating
    const confirmed = window.confirm(
      'This will populate your database with sample data including:\n\n' +
      '• Categories (Men\'s, Women\'s, T-Shirts, Dresses, etc.)\n' +
      '• Collections (Premium Fashion, Summer Collection, etc.)\n' +
      '• Drops (Spring Collection, New Arrivals, etc.)\n' +
      '• Products (8 clothing items with variants)\n' +
      '• FAQs (6 common questions)\n' +
      '• Coupons (3 discount codes)\n' +
      '• Reviews (sample product reviews)\n\n' +
      'Note: This will use UPSERT, so existing data with matching slugs/names will be updated.\n\n' +
      'Continue?'
    );

    if (!confirmed) return;

    setIsPopulating(true);
    try {
      const token = localStorage.getItem('bjclothing_auth_token');
      const csrfToken = localStorage.getItem('bjclothing_csrf_token');
      
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      if (csrfToken) {
        headers['X-CSRF-Token'] = csrfToken;
      }

      const response = await fetch('/api/data/populate', {
        method: 'POST',
        headers,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to populate sample data');
      }

      toast({ 
        title: 'Sample Data Populated Successfully!', 
        description: result.message || `Created: ${JSON.stringify(result.results)}` 
      });
      
      // Reload the page to reflect changes
      setTimeout(() => {
        window.location.reload();
      }, 1500);

    } catch (error) {
      toast({ 
        title: 'Populate Failed', 
        description: (error as Error).message, 
        variant: 'destructive' 
      });
    } finally {
      setIsPopulating(false);
    }
  };

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5" />
            Media Gallery Management
          </CardTitle>
          <CardDescription>
            Export and import your media gallery as ZIP files. Media files are excluded from Git to keep your repository lightweight.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Button onClick={handleExportMedia} disabled={isExportingMedia} className="w-full">
            {isExportingMedia ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            Export Media Gallery
          </Button>
          
          <Button asChild className="w-full" disabled={isImportingMedia}>
            <label htmlFor="import-media-file" className="cursor-pointer">
              {isImportingMedia ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FolderOpen className="mr-2 h-4 w-4" />}
              Import Media Gallery
              <input 
                id="import-media-file" 
                type="file" 
                accept=".zip" 
                className="sr-only" 
                onChange={handleImportMedia} 
              />
            </label>
          </Button>
        </CardContent>
      </Card>
      <Card className="md:col-span-1">
        <CardHeader>
          <CardTitle>Export Data</CardTitle>
          <CardDescription>Download all your store data as a single ZIP file. This includes products, orders, users, and all settings.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleExport} disabled={isExporting} className="w-full">
            {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            Export All Data
          </Button>
        </CardContent>
      </Card>

      <Card className="md:col-span-1">
        <CardHeader>
          <CardTitle>Create Backup</CardTitle>
          <CardDescription>Create a timestamped backup of your current data inside a `_backups` folder in your project directory.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleBackup} disabled={isBackingUp} className="w-full">
            {isBackingUp ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Archive className="mr-2 h-4 w-4" />}
            Create Instant Backup
          </Button>
        </CardContent>
      </Card>
      
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>Import Data</CardTitle>
          <CardDescription>Restore your store from a previously exported ZIP file. This will overwrite all current data.</CardDescription>
        </CardHeader>
        <CardContent>
           <Alert variant="destructive" className="mb-4">
              <ServerCrash className="h-4 w-4" />
              <AlertTitle>Warning!</AlertTitle>
              <AlertDescription>
                Importing data will completely replace your current products, orders, users, and settings. This action cannot be undone. It is highly recommended to create a backup before importing.
              </AlertDescription>
            </Alert>
          <Button asChild className="w-full" disabled={isImporting}>
            <label htmlFor="import-file" className="cursor-pointer">
              {isImporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
              Choose ZIP File to Import
              <input id="import-file" type="file" accept=".zip" className="sr-only" onChange={handleImport} />
            </label>
          </Button>
        </CardContent>
      </Card>

      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Populate Sample Data
          </CardTitle>
          <CardDescription>
            Populate your database with realistic sample data including categories, collections, products, FAQs, coupons, and reviews. Perfect for testing and demonstrations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handlePopulate} disabled={isPopulating} className="w-full" variant="outline">
            {isPopulating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Database className="mr-2 h-4 w-4" />}
            Populate Sample Data
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
