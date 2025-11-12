'use server';

import { getSupabaseServer } from './supabase';
import { unstable_noStore as noStore } from 'next/cache';

/**
 * Supabase-based data service
 * Replaces the file-based data-service.ts
 */

// Helper to convert database snake_case to camelCase
function toCamelCase(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) {
    return obj.map(item => toCamelCase(item));
  }
  if (typeof obj !== 'object') return obj;
  
  const converted: any = {};
  for (const [key, value] of Object.entries(obj)) {
    const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    converted[camelKey] = toCamelCase(value);
  }
  return converted;
}

// Helper to convert camelCase to database snake_case
function toSnakeCase(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) {
    return obj.map(item => toSnakeCase(item));
  }
  if (typeof obj !== 'object') return obj;
  
  const converted: any = {};
  for (const [key, value] of Object.entries(obj)) {
    const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
    converted[snakeKey] = toSnakeCase(value);
  }
  return converted;
}

// Helper to handle date conversion
function convertDates(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) {
    return obj.map(item => convertDates(item));
  }
  if (typeof obj === 'object') {
    const converted: any = {};
    for (const [key, value] of Object.entries(obj)) {
      if ((key === 'createdAt' || key === 'updatedAt' || key === 'created_at' || key === 'updated_at' || key === 'date' || key === 'startDate' || key === 'endDate' || key === 'start_date' || key === 'end_date') && value) {
        converted[key] = value instanceof Date ? value : new Date(value as string);
      } else {
        converted[key] = convertDates(value);
      }
    }
    return converted;
  }
  return obj;
}

export { toCamelCase, toSnakeCase, convertDates };

