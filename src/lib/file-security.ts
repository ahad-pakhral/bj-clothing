import { File } from 'buffer';

// Maximum file size: 10MB
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Allowed MIME types for images
const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
];

// Allowed file extensions
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  sanitizedFilename?: string;
}

/**
 * Validates file size
 */
export function validateFileSize(file: File): { valid: boolean; error?: string } {
  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File size exceeds maximum allowed size of ${MAX_FILE_SIZE / (1024 * 1024)}MB`,
    };
  }
  
  if (file.size === 0) {
    return {
      valid: false,
      error: 'File is empty',
    };
  }
  
  return { valid: true };
}

/**
 * Validates file MIME type
 */
export function validateMimeType(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: `File type ${file.type} is not allowed. Allowed types: ${ALLOWED_IMAGE_TYPES.join(', ')}`,
    };
  }
  
  return { valid: true };
}

/**
 * Validates file extension
 */
export function validateFileExtension(filename: string): { valid: boolean; error?: string } {
  const ext = filename.toLowerCase().substring(filename.lastIndexOf('.'));
  
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      error: `File extension ${ext} is not allowed. Allowed extensions: ${ALLOWED_EXTENSIONS.join(', ')}`,
    };
  }
  
  return { valid: true };
}

/**
 * Sanitizes filename to prevent path traversal and other attacks
 */
export function sanitizeFilename(filename: string): string {
  // Remove path separators and directory traversal attempts
  let sanitized = filename
    .replace(/[\/\\]/g, '') // Remove path separators
    .replace(/\.\./g, '') // Remove directory traversal
    .replace(/[^a-zA-Z0-9._-]/g, '_') // Replace invalid chars with underscore
    .trim();
  
  // Ensure it's not empty and has an extension
  if (!sanitized || !sanitized.includes('.')) {
    sanitized = `file_${Date.now()}.jpg`;
  }
  
  // Limit filename length
  if (sanitized.length > 255) {
    const ext = sanitized.substring(sanitized.lastIndexOf('.'));
    sanitized = sanitized.substring(0, 255 - ext.length) + ext;
  }
  
  return sanitized;
}

/**
 * Comprehensive file validation
 */
export function validateFile(file: File): FileValidationResult {
  // Validate file size
  const sizeCheck = validateFileSize(file);
  if (!sizeCheck.valid) {
    return sizeCheck;
  }
  
  // Validate MIME type
  const mimeCheck = validateMimeType(file);
  if (!mimeCheck.valid) {
    return mimeCheck;
  }
  
  // Validate extension
  const extCheck = validateFileExtension(file.name);
  if (!extCheck.valid) {
    return extCheck;
  }
  
  // Sanitize filename
  const sanitizedFilename = sanitizeFilename(file.name);
  
  return {
    valid: true,
    sanitizedFilename,
  };
}

/**
 * Validates ZIP file
 */
export function validateZipFile(file: File): { valid: boolean; error?: string } {
  // Check size (larger limit for ZIP files: 100MB)
  const maxZipSize = 100 * 1024 * 1024;
  if (file.size > maxZipSize) {
    return {
      valid: false,
      error: `ZIP file size exceeds maximum allowed size of ${maxZipSize / (1024 * 1024)}MB`,
    };
  }
  
  if (file.size === 0) {
    return {
      valid: false,
      error: 'ZIP file is empty',
    };
  }
  
  // Check MIME type
  const allowedZipTypes = ['application/zip', 'application/x-zip-compressed', 'application/octet-stream'];
  if (!allowedZipTypes.includes(file.type) && !file.name.toLowerCase().endsWith('.zip')) {
    return {
      valid: false,
      error: 'File must be a ZIP archive',
    };
  }
  
  return { valid: true };
}

