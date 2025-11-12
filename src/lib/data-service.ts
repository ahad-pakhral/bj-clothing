
'use server';

import fs from 'fs/promises';
import path from 'path';
import { unstable_noStore as noStore } from 'next/cache';

const dataDir = path.join(process.cwd(), 'src', 'data');

async function readData<T>(filename: string): Promise<T> {
  noStore(); // Ensures we always read the latest from the file
  const filePath = path.join(dataDir, filename);
  try {
    const fileContent = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(fileContent) as T;
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === 'ENOENT') {
      // File doesn't exist - return empty structure
      return {} as unknown as T;
    }
    if (err.code === 'EPIPE') {
      // Broken pipe - retry once
      try {
        const fileContent = await fs.readFile(filePath, 'utf-8');
        return JSON.parse(fileContent) as T;
      } catch (retryError) {
        console.error(`Error reading data from ${filename} after retry:`, retryError);
        throw new Error(`Could not read data from ${filename}.`);
      }
    }
    console.error(`Error reading data from ${filename}:`, error);
    throw new Error(`Could not read data from ${filename}.`);
  }
}

async function writeData<T>(filename: string, data: T): Promise<void> {
  const filePath = path.join(dataDir, filename);
  try {
    const fileContent = JSON.stringify(data, null, 2);
    await fs.writeFile(filePath, fileContent, 'utf-8');
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === 'EPIPE') {
      // Broken pipe - retry once after a brief delay
      await new Promise(resolve => setTimeout(resolve, 100));
      try {
        const fileContent = JSON.stringify(data, null, 2);
        await fs.writeFile(filePath, fileContent, 'utf-8');
        return;
      } catch (retryError) {
        console.error(`Error writing data to ${filename} after retry:`, retryError);
        throw new Error(`Could not write data to ${filename}.`);
      }
    }
    console.error(`Error writing data to ${filename}:`, error);
    throw new Error(`Could not write data to ${filename}.`);
  }
}

export { readData, writeData };
