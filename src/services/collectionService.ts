'use server';

import type { Collection, CollectionDataInput, SelectOption } from '@/types';
import { getSupabaseServer } from '@/lib/supabase';
import { toCamelCase, convertDates } from '@/lib/supabase-data-service';

export async function getCollections(
  lastVisible?: any,
  pageSize: number = 10,
  publishedOnly: boolean = false
): Promise<{ collections: Collection[], nextLastVisible: any | null }> {
  console.log("[SUPABASE] Fetching collections...");
  const supabase = getSupabaseServer();
  
  let query = supabase
    .from('collections')
    .select('*')
    .order('order_index', { ascending: true });
  
  const { data, error } = await query;
  
  if (error) {
    console.error(`[SUPABASE] Error fetching collections:`, error);
    return { collections: [], nextLastVisible: null };
  }
  
  const collections = (data || []).map(col => {
    const converted = convertDates(toCamelCase(col));
    return {
      ...converted,
      heroImage: converted.image || converted.heroImage,
    } as Collection;
  });
  
  return { collections: collections as Collection[], nextLastVisible: null };
}

export async function getAllCollectionOptions(): Promise<SelectOption[]> {
  console.log("[SUPABASE] Fetching all collection options...");
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('collections')
    .select('id, name')
    .order('order_index', { ascending: true });
  
  if (error) {
    console.error(`[SUPABASE] Error fetching collection options:`, error);
    return [];
  }
  
  return (data || []).map(col => ({ id: col.id, name: col.name }));
}

export async function getCollectionById(collectionId: string): Promise<Collection | null> {
  console.log(`[SUPABASE] Fetching collection by ID: ${collectionId}`);
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('collections')
    .select('*')
    .eq('id', collectionId)
    .single();
  
  if (error || !data) {
    console.error(`[SUPABASE] Error fetching collection:`, error);
    return null;
  }
  
  const converted = convertDates(toCamelCase(data));
  return {
    ...converted,
    heroImage: converted.image || converted.heroImage,
  } as Collection;
}

export async function addCollection(collectionData: CollectionDataInput): Promise<Collection> {
  console.log(`[SUPABASE] Adding collection:`, collectionData);
  const supabase = getSupabaseServer();
  
  const slug = collectionData.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  
  const dbData: any = {
    name: collectionData.name,
    slug: slug,
    description: collectionData.description,
    image: collectionData.heroImage,
    order_index: 0,
  };
  
  const { data: newCollection, error } = await supabase
    .from('collections')
    .insert(dbData)
    .select()
    .single();
  
  if (error || !newCollection) {
    console.error(`[SUPABASE] Error adding collection:`, error);
    throw new Error(`Failed to add collection: ${error?.message || 'Unknown error'}`);
  }
  
  const converted = convertDates(toCamelCase(newCollection));
  return {
    ...converted,
    heroImage: converted.image || converted.heroImage,
  } as Collection;
}

export async function updateCollection(collectionId: string, collectionData: Partial<CollectionDataInput>): Promise<Collection> {
  console.log(`[SUPABASE] Updating collection: ${collectionId}`, collectionData);
  const supabase = getSupabaseServer();
  
  const updateData: any = {};
  
  if (collectionData.name !== undefined) {
    updateData.name = collectionData.name;
    updateData.slug = collectionData.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  }
  if (collectionData.description !== undefined) updateData.description = collectionData.description;
  // Update image if heroImage is provided (including empty string to clear)
  if (collectionData.heroImage !== undefined) {
    updateData.image = collectionData.heroImage;
    console.log(`[SUPABASE] Updating collection image to: ${collectionData.heroImage}`);
  }
  
  console.log(`[SUPABASE] Collection update data:`, updateData);
  updateData.updated_at = new Date().toISOString();
  
  const { data: updatedCollection, error } = await supabase
    .from('collections')
    .update(updateData)
    .eq('id', collectionId)
    .select()
    .single();
  
  if (error || !updatedCollection) {
    console.error(`[SUPABASE] Error updating collection:`, error);
    throw new Error(`Failed to update collection: ${error?.message || 'Unknown error'}`);
  }
  
  const converted = convertDates(toCamelCase(updatedCollection));
  return {
    ...converted,
    heroImage: converted.image || converted.heroImage,
  } as Collection;
}

export async function deleteCollection(collectionId: string): Promise<void> {
  console.log(`[SUPABASE] Deleting collection: ${collectionId}`);
  const supabase = getSupabaseServer();
  
  const { error } = await supabase
    .from('collections')
    .delete()
    .eq('id', collectionId);
  
  if (error) {
    console.error(`[SUPABASE] Error deleting collection:`, error);
    throw new Error(`Failed to delete collection: ${error.message}`);
  }
}
