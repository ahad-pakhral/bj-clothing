'use server';

import type { Drop, DropDataInput, SelectOption } from '@/types';
import { getSupabaseServer } from '@/lib/supabase';
import { toCamelCase, convertDates } from '@/lib/supabase-data-service';

export async function getDrops(
  lastVisible?: any,
  pageSize: number = 10,
  publishedOnly: boolean = false
): Promise<{ drops: Drop[], nextLastVisible: any | null }> {
  console.log("[SUPABASE] Fetching drops...");
  const supabase = getSupabaseServer();
  
  let query = supabase
    .from('drops')
    .select('*');
  
  if (publishedOnly) {
    query = query.eq('is_active', true);
  }
  
  query = query.order('created_at', { ascending: false });
  
  const { data, error } = await query;
  
  if (error) {
    console.error(`[SUPABASE] Error fetching drops:`, error);
    return { drops: [], nextLastVisible: null };
  }
  
  const drops = (data || []).map(drop => {
    const converted = convertDates(toCamelCase(drop));
    return {
      ...converted,
      heroImage: converted.image || converted.heroImage,
      status: converted.isActive ? 'published' : 'draft',
    } as Drop;
  });
  
  return { drops, nextLastVisible: null };
}

export async function getAllDropOptions(): Promise<SelectOption[]> {
  console.log("[SUPABASE] Fetching all drop options...");
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('drops')
    .select('id, name')
    .eq('is_active', true)
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error(`[SUPABASE] Error fetching drop options:`, error);
    return [];
  }
  
  return (data || []).map(drop => ({ id: drop.id, name: drop.name }));
}

export async function getDropById(dropId: string): Promise<Drop | null> {
  console.log(`[SUPABASE] Fetching drop by ID: ${dropId}`);
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('drops')
    .select('*')
    .eq('id', dropId)
    .single();
  
  if (error || !data) {
    console.error(`[SUPABASE] Error fetching drop:`, error);
    return null;
  }
  
  const converted = convertDates(toCamelCase(data));
  return {
    ...converted,
    heroImage: converted.image || converted.heroImage,
    status: converted.isActive ? 'published' : 'draft',
  } as Drop;
}

export async function addDrop(dropData: DropDataInput): Promise<Drop> {
  console.log(`[SUPABASE] Adding drop:`, dropData);
  const supabase = getSupabaseServer();
  
  const slug = dropData.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  
  const dbData: any = {
    name: dropData.name,
    slug: slug,
    description: dropData.description,
    image: dropData.heroImage,
    is_active: dropData.status === 'published' || dropData.isFeatured || true,
    start_date: dropData.startDate ? new Date(dropData.startDate).toISOString() : null,
    end_date: dropData.endDate ? new Date(dropData.endDate).toISOString() : null,
  };
  
  const { data: newDrop, error } = await supabase
    .from('drops')
    .insert(dbData)
    .select()
    .single();
  
  if (error || !newDrop) {
    console.error(`[SUPABASE] Error adding drop:`, error);
    throw new Error(`Failed to add drop: ${error?.message || 'Unknown error'}`);
  }
  
  const converted = convertDates(toCamelCase(newDrop));
  return {
    ...converted,
    heroImage: converted.image || converted.heroImage,
    status: converted.isActive ? 'published' : 'draft',
  } as Drop;
}

export async function updateDrop(dropId: string, dropData: Partial<DropDataInput>): Promise<Drop> {
  console.log(`[SUPABASE] Updating drop: ${dropId}`, dropData);
  const supabase = getSupabaseServer();
  
  const updateData: any = {};
  
  if (dropData.name !== undefined) {
    updateData.name = dropData.name;
    updateData.slug = dropData.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  }
  if (dropData.description !== undefined) updateData.description = dropData.description;
  // Update image if heroImage is provided (including empty string to clear)
  if (dropData.heroImage !== undefined) {
    updateData.image = dropData.heroImage;
    console.log(`[SUPABASE] Updating drop image to: ${dropData.heroImage}`);
  }
  if (dropData.status !== undefined) updateData.is_active = dropData.status === 'published';
  if (dropData.startDate !== undefined) updateData.start_date = dropData.startDate ? new Date(dropData.startDate).toISOString() : null;
  if (dropData.endDate !== undefined) updateData.end_date = dropData.endDate ? new Date(dropData.endDate).toISOString() : null;
  
  updateData.updated_at = new Date().toISOString();
  console.log(`[SUPABASE] Drop update data:`, updateData);
  
  const { data: updatedDrop, error } = await supabase
    .from('drops')
    .update(updateData)
    .eq('id', dropId)
    .select()
    .single();
  
  if (error || !updatedDrop) {
    console.error(`[SUPABASE] Error updating drop:`, error);
    throw new Error(`Failed to update drop: ${error?.message || 'Unknown error'}`);
  }
  
  const converted = convertDates(toCamelCase(updatedDrop));
  return {
    ...converted,
    heroImage: converted.image || converted.heroImage,
    status: converted.isActive ? 'published' : 'draft',
  } as Drop;
}

export async function deleteDrop(dropId: string): Promise<void> {
  console.log(`[SUPABASE] Deleting drop: ${dropId}`);
  const supabase = getSupabaseServer();
  
  const { error } = await supabase
    .from('drops')
    .delete()
    .eq('id', dropId);
  
  if (error) {
    console.error(`[SUPABASE] Error deleting drop:`, error);
    throw new Error(`Failed to delete drop: ${error.message}`);
  }
}
