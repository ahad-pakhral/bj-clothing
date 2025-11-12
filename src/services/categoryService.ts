'use server';

import type { Category, CategoryDataInput } from '@/types';
import { getSupabaseServer } from '@/lib/supabase';
import { toCamelCase, convertDates } from '@/lib/supabase-data-service';

export async function getCategories(
  lastVisible?: any,
  pageSize: number = 10,
  publishedOnly: boolean = false
): Promise<{ categories: Category[], nextLastVisible: any | null }> {
  console.log("[SUPABASE] Fetching categories...");
  const supabase = getSupabaseServer();
  
  let query = supabase
    .from('categories')
    .select('*')
    .order('order_index', { ascending: true });
  
  const { data, error } = await query;
  
  if (error) {
    console.error(`[SUPABASE] Error fetching categories:`, error);
    return { categories: [], nextLastVisible: null };
  }
  
  let categories = (data || []).map(cat => {
    const converted = convertDates(toCamelCase(cat));
    return {
      ...converted,
      heroImage: converted.image || converted.heroImage,
    } as Category;
  });
  
  // Filter by published status if needed (categories don't have status in DB, so we'll skip this)
  // Note: Update schema to add status if needed, or remove this filter
  
  return { categories: categories as Category[], nextLastVisible: null };
}

export async function getAllCategoryOptions(): Promise<Array<{id: string, name: string}>> {
  console.log("[SUPABASE] Fetching all category options...");
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('categories')
    .select('id, name')
    .order('order_index', { ascending: true });
  
  if (error) {
    console.error(`[SUPABASE] Error fetching category options:`, error);
    return [];
  }
  
  return (data || []).map(cat => ({ id: cat.id, name: cat.name }));
}

export async function getCategoryById(categoryId: string): Promise<Category | null> {
  console.log(`[SUPABASE] Fetching category by ID: ${categoryId}`);
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('id', categoryId)
    .single();
  
  if (error || !data) {
    console.error(`[SUPABASE] Error fetching category:`, error);
    return null;
  }
  
  const converted = convertDates(toCamelCase(data));
  return {
    ...converted,
    heroImage: converted.image || converted.heroImage,
  } as Category;
}

export async function addCategory(categoryData: CategoryDataInput): Promise<Category> {
  console.log(`[SUPABASE] Adding category:`, categoryData);
  const supabase = getSupabaseServer();
  
  // Generate slug from name
  const slug = categoryData.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  
  const dbData: any = {
    name: categoryData.name,
    slug: slug,
    description: categoryData.description,
    image: categoryData.heroImage || categoryData.image,
    order_index: 0, // Will need to be set properly
  };
  
  const { data: newCategory, error } = await supabase
    .from('categories')
    .insert(dbData)
    .select()
    .single();
  
  if (error || !newCategory) {
    console.error(`[SUPABASE] Error adding category:`, error);
    throw new Error(`Failed to add category: ${error?.message || 'Unknown error'}`);
  }
  
  const converted = convertDates(toCamelCase(newCategory));
  return {
    ...converted,
    heroImage: converted.image || converted.heroImage,
  } as Category;
}

export async function updateCategory(categoryId: string, categoryData: Partial<CategoryDataInput>): Promise<Category> {
  console.log(`[SUPABASE] Updating category: ${categoryId}`, categoryData);
  const supabase = getSupabaseServer();
  
  const updateData: any = {};
  
  if (categoryData.name !== undefined) {
    updateData.name = categoryData.name;
    updateData.slug = categoryData.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  }
  if (categoryData.description !== undefined) updateData.description = categoryData.description;
  // Update image if heroImage or image is provided (including empty string to clear)
  if (categoryData.heroImage !== undefined) {
    updateData.image = categoryData.heroImage;
    console.log(`[SUPABASE] Updating category image to: ${categoryData.heroImage}`);
  } else if (categoryData.image !== undefined) {
    updateData.image = categoryData.image;
    console.log(`[SUPABASE] Updating category image to: ${categoryData.image}`);
  }
  
  console.log(`[SUPABASE] Category update data:`, updateData);
  updateData.updated_at = new Date().toISOString();
  
  const { data: updatedCategory, error } = await supabase
    .from('categories')
    .update(updateData)
    .eq('id', categoryId)
    .select()
    .single();
  
  if (error || !updatedCategory) {
    console.error(`[SUPABASE] Error updating category:`, error);
    throw new Error(`Failed to update category: ${error?.message || 'Unknown error'}`);
  }
  
  const converted = convertDates(toCamelCase(updatedCategory));
  return {
    ...converted,
    heroImage: converted.image || converted.heroImage,
  } as Category;
}

export async function deleteCategory(categoryId: string): Promise<void> {
  console.log(`[SUPABASE] Deleting category: ${categoryId}`);
  const supabase = getSupabaseServer();
  
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', categoryId);
  
  if (error) {
    console.error(`[SUPABASE] Error deleting category:`, error);
    throw new Error(`Failed to delete category: ${error.message}`);
  }
}
