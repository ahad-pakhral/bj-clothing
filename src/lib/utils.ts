import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Generates an array of keywords from a string for searching.
 * @param name The string to generate keywords from.
 * @returns An array of lowercase keywords.
 */
export const generateKeywords = (name: string): string[] => {
  if (!name) return [];
  // Simple keyword generation: lowercase, split by space, filter short words
  const cleanedName = name.toLowerCase().replace(/[^a-zA-Z0-9\s]/g, '');
  const keywords = new Set(cleanedName.split(' ').filter(word => word.length > 2));
  return Array.from(keywords);
};
