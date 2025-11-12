'use server';

import type { Product, ShopFilters, Review } from '@/types';
import { getSupabaseServer } from '@/lib/supabase';
import { toCamelCase, convertDates, toSnakeCase } from '@/lib/supabase-data-service';
import { generateKeywords } from '@/lib/utils';
import { stat } from 'fs/promises';
import path from 'path';

async function calculateAverageRating(productId: string): Promise<number | undefined> {
  const supabase = getSupabaseServer();
  
  const { data: reviews, error } = await supabase
    .from('reviews')
    .select('rating')
    .eq('product_id', productId);
  
  if (error || !reviews || reviews.length === 0) {
        return undefined;
    }

  const totalRating = reviews.reduce((sum, review) => sum + (review.rating || 0), 0);
  const averageRating = totalRating / reviews.length;
    
    return parseFloat(averageRating.toFixed(1));
}

export async function getProducts(
  page: number = 1,
  pageSize: number = 12,
  filters?: ShopFilters,
  publishedOnly: boolean = false
): Promise<{ products: Product[], totalPages: number }> {
  console.log(`[SUPABASE] Fetching products with page: ${page}, pageSize: ${pageSize}, filters:`, filters);
  const supabase = getSupabaseServer();
  
  let query = supabase
    .from('products')
    .select('*', { count: 'exact' });

  if (publishedOnly) {
    query = query.eq('status', 'published');
  }

  // Apply filters
  if (filters) {
    // Status filter (if not using publishedOnly)
    if (filters.status && !publishedOnly) {
      if (filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }
    }
    
    if (filters.searchTerm) {
      query = query.or(`name.ilike.%${filters.searchTerm}%,name_lowercase.ilike.%${filters.searchTerm}%,description.ilike.%${filters.searchTerm}%,id.ilike.%${filters.searchTerm}%`);
    }
    if (filters.categoryIds?.length) {
      query = query.in('category_id', filters.categoryIds);
    }
    if (filters.collectionIds?.length) {
      query = query.in('collection_id', filters.collectionIds);
    }
    if (filters.dropIds?.length) {
      query = query.in('drop_id', filters.dropIds);
    }
    if (filters.minPrice !== undefined) {
      query = query.gte('price', filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      query = query.lte('price', filters.maxPrice);
    }
    if (filters.colors?.length) {
      query = query.overlaps('available_colors', filters.colors);
    }
    if (filters.sizes?.length) {
      query = query.overlaps('available_sizes', filters.sizes);
    }
    if (filters.materials?.length) {
      query = query.overlaps('materials', filters.materials);
    }
  }
  
  // Sorting
  if (filters?.sort) {
    const [field, order] = filters.sort.split('-');
    const ascending = order === 'asc';
    
    if (field === 'name') {
      query = query.order('name', { ascending });
    } else if (field === 'price') {
      query = query.order('price', { ascending });
    } else if (field === 'createdAt') {
      query = query.order('created_at', { ascending });
    } else {
      query = query.order('created_at', { ascending: false });
    }
  } else {
    // Default: order by created_at desc
    query = query.order('created_at', { ascending: false });
  }
  
  // Pagination
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);
  
  const { data, error, count } = await query;
  
  if (error) {
    console.error(`[SUPABASE] Error fetching products:`, error);
    return { products: [], totalPages: 0 };
  }
  
  const products = (data || []).map(product => {
    const converted = convertDates(toCamelCase(product));
    return {
      ...converted,
      originalPrice: converted.originalPrice,
      categoryId: converted.categoryId,
      collectionId: converted.collectionId,
      dropId: converted.dropId,
      availableColors: converted.availableColors || [],
      availableSizes: converted.availableSizes || [],
      images: converted.images || [],
      variants: converted.variants || [],
      nameKeywords: converted.nameKeywords || [],
    } as Product;
  });
  
  const totalPages = Math.ceil((count || 0) / pageSize);
  
  return { products, totalPages };
}

export async function getProductById(id: string): Promise<Product | null> {
  console.log(`[SUPABASE] Fetching product by ID: ${id}`);
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error || !data) {
    console.error(`[SUPABASE] Error fetching product:`, error);
    return null;
  }
  
  const converted = convertDates(toCamelCase(data));
  
  // Calculate average rating
  const rating = await calculateAverageRating(id);
  
  return {
    ...converted,
    originalPrice: converted.originalPrice,
    categoryId: converted.categoryId,
    collectionId: converted.collectionId,
    dropId: converted.dropId,
    availableColors: converted.availableColors || [],
    availableSizes: converted.availableSizes || [],
    images: converted.images || [],
    variants: converted.variants || [],
    nameKeywords: converted.nameKeywords || [],
    rating,
  } as Product;
}

export async function addProduct(productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
  console.log(`[SUPABASE] Adding product:`, productData);
  const supabase = getSupabaseServer();
  
  const dbData: any = {
    name: productData.name,
    name_lowercase: productData.name.toLowerCase(),
    name_keywords: productData.nameKeywords || generateKeywords(productData.name),
    price: productData.price,
    original_price: productData.originalPrice,
    image: productData.image,
    images: productData.images || [],
    category_id: productData.categoryId,
    collection_id: productData.collectionId,
    drop_id: productData.dropId,
    materials: productData.materials || [],
    occasion: productData.occasion,
    description: productData.description,
    available_colors: productData.availableColors || [],
    available_sizes: productData.availableSizes || [],
    variants: productData.variants || [],
    status: productData.status || 'published',
  };
  
  const { data: newProduct, error } = await supabase
    .from('products')
    .insert(dbData)
    .select()
    .single();
  
  if (error || !newProduct) {
    console.error(`[SUPABASE] Error adding product:`, error);
    throw new Error(`Failed to add product: ${error?.message || 'Unknown error'}`);
  }
  
  const converted = convertDates(toCamelCase(newProduct));
  return {
    ...converted,
    originalPrice: converted.originalPrice,
    categoryId: converted.categoryId,
    collectionId: converted.collectionId,
    dropId: converted.dropId,
    availableColors: converted.availableColors || [],
    availableSizes: converted.availableSizes || [],
    images: converted.images || [],
    variants: converted.variants || [],
    nameKeywords: converted.nameKeywords || [],
  } as Product;
}

export async function updateProduct(productId: string, productData: Partial<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>): Promise<void> {
  console.log(`[SUPABASE] Updating product: ${productId}`, productData);
  const supabase = getSupabaseServer();
  
  const updateData: any = {};
  
  if (productData.name !== undefined) {
    updateData.name = productData.name;
    updateData.name_lowercase = productData.name.toLowerCase();
    updateData.name_keywords = productData.nameKeywords || generateKeywords(productData.name);
  }
  if (productData.price !== undefined) updateData.price = productData.price;
  if (productData.originalPrice !== undefined) updateData.original_price = productData.originalPrice;
  if (productData.image !== undefined) updateData.image = productData.image;
  if (productData.images !== undefined) updateData.images = productData.images;
  if (productData.categoryId !== undefined) updateData.category_id = productData.categoryId;
  if (productData.collectionId !== undefined) updateData.collection_id = productData.collectionId;
  if (productData.dropId !== undefined) updateData.drop_id = productData.dropId;
  if (productData.materials !== undefined) updateData.materials = productData.materials;
  if (productData.occasion !== undefined) updateData.occasion = productData.occasion;
  if (productData.description !== undefined) updateData.description = productData.description;
  if (productData.availableColors !== undefined) updateData.available_colors = productData.availableColors;
  if (productData.availableSizes !== undefined) updateData.available_sizes = productData.availableSizes;
  if (productData.variants !== undefined) updateData.variants = productData.variants;
  if (productData.status !== undefined) updateData.status = productData.status;
  
  updateData.updated_at = new Date().toISOString();
  
  const { error } = await supabase
    .from('products')
    .update(updateData)
    .eq('id', productId);
  
  if (error) {
    console.error(`[SUPABASE] Error updating product:`, error);
    throw new Error(`Failed to update product: ${error.message}`);
  }
  
  // Update rating if reviews exist
  const rating = await calculateAverageRating(productId);
  if (rating !== undefined) {
    await supabase
      .from('products')
      .update({ rating })
      .eq('id', productId);
  }
}

export async function getAllUniqueSizes(): Promise<string[]> {
  console.log(`[SUPABASE] Fetching all unique sizes from products...`);
  const supabase = getSupabaseServer();
  
  // Fetch all published products with their sizes and variants
  const { data, error } = await supabase
    .from('products')
    .select('available_sizes, variants')
    .eq('status', 'published');
  
  if (error) {
    console.error(`[SUPABASE] Error fetching sizes:`, error);
    return [];
  }
  
  const sizeSet = new Set<string>();
  
  // Extract sizes from available_sizes arrays
  if (data) {
    data.forEach(product => {
      if (product.available_sizes && Array.isArray(product.available_sizes)) {
        product.available_sizes.forEach((size: string) => {
          if (size && size.trim()) {
            sizeSet.add(size.trim());
          }
        });
      }
      
      // Extract sizes from variants
      if (product.variants && Array.isArray(product.variants)) {
        product.variants.forEach((variant: any) => {
          if (variant && variant.size && variant.size.trim()) {
            sizeSet.add(variant.size.trim());
          }
        });
      }
    });
  }
  
  // Convert to array and sort intelligently
  const sizes = Array.from(sizeSet);
  
  // Sort: numbers first (numerically), then alphabetical
  sizes.sort((a, b) => {
    const aNum = parseFloat(a);
    const bNum = parseFloat(b);
    const aIsNum = !isNaN(aNum);
    const bIsNum = !isNaN(bNum);
    
    if (aIsNum && bIsNum) {
      return aNum - bNum; // Numeric sort
    } else if (aIsNum) {
      return -1; // Numbers come first
    } else if (bIsNum) {
      return 1; // Numbers come first
    } else {
      return a.localeCompare(b); // Alphabetical sort
    }
  });
  
  console.log(`[SUPABASE] Found ${sizes.length} unique sizes:`, sizes);
  return sizes;
}

export async function deleteProduct(productId: string): Promise<void> {
  console.log(`[SUPABASE] Deleting product: ${productId}`);
  const supabase = getSupabaseServer();
  
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', productId);
  
  if (error) {
    console.error(`[SUPABASE] Error deleting product:`, error);
    throw new Error(`Failed to delete product: ${error.message}`);
  }
}

export async function updateStock(productId: string, variantId: string, quantity: number): Promise<void> {
  console.log(`[SUPABASE] Updating stock for product ${productId}, variant ${variantId}: ${quantity}`);
  const supabase = getSupabaseServer();
  
  const product = await getProductById(productId);
  if (!product) {
    throw new Error('Product not found');
  }
  
  const updatedVariants = product.variants.map(variant => {
    if (variant.id === variantId) {
      return { ...variant, stock: quantity };
    }
    return variant;
  });
  
  await updateProduct(productId, { variants: updatedVariants });
}

export async function scrubImageReferences(imagePath: string): Promise<void> {
  console.log(`[SUPABASE] Scrubbing image references for: ${imagePath}`);
  const supabase = getSupabaseServer();
  
  // Update products
  const { data: products } = await supabase.from('products').select('id, image, images');
  if (products) {
    for (const product of products) {
      const updates: any = {};
      let needsUpdate = false;
      
      if (product.image === imagePath) {
        updates.image = '';
        needsUpdate = true;
      }
      
      if (product.images && Array.isArray(product.images)) {
        const filteredImages = product.images.filter((img: string) => img !== imagePath);
        if (filteredImages.length !== product.images.length) {
          updates.images = filteredImages;
          needsUpdate = true;
        }
      }
      
      if (needsUpdate) {
        await supabase.from('products').update(updates).eq('id', product.id);
      }
    }
  }
  
  // Update categories, collections, drops
  const tables = ['categories', 'collections', 'drops'];
  for (const table of tables) {
    const { data } = await supabase.from(table).select('id, image');
    if (data) {
      for (const item of data) {
        if (item.image === imagePath) {
          await supabase.from(table).update({ image: '' }).eq('id', item.id);
        }
      }
    }
  }
  
  // Update settings (homepage config)
  const { data: settings } = await supabase.from('settings').select('key, value').eq('key', 'homepageConfig');
  if (settings && settings.length > 0) {
    const config = settings[0].value;
    if (config?.heroImageURL === imagePath) {
      await supabase
        .from('settings')
        .update({ value: { ...config, heroImageURL: '' } })
        .eq('key', 'homepageConfig');
    }
  }
}

export async function scrubAllMissingImages(): Promise<{ removed: number; details: string[] }> {
  console.log(`[SUPABASE] Scrubbing all missing images`);
  const supabase = getSupabaseServer();
  const details: string[] = [];
  let removed = 0;
  
  const MEDIA_DIR = path.join(process.cwd(), 'public', 'media');
  
  // Check products
  const { data: products } = await supabase.from('products').select('id, name, image, images');
  if (products) {
    for (const product of products) {
      const updates: any = {};
      let needsUpdate = false;
      
      if (product.image) {
        const imagePath = path.join(MEDIA_DIR, path.basename(product.image));
        try {
          await stat(imagePath);
        } catch {
          updates.image = '';
          needsUpdate = true;
          removed++;
          details.push(`Product ${product.name}: removed missing image ${product.image}`);
        }
      }
      
      if (product.images && Array.isArray(product.images)) {
        const validImages = [];
        for (const img of product.images) {
          const imagePath = path.join(MEDIA_DIR, path.basename(img));
          try {
            await stat(imagePath);
            validImages.push(img);
          } catch {
            removed++;
            details.push(`Product ${product.name}: removed missing image ${img}`);
          }
        }
        if (validImages.length !== product.images.length) {
          updates.images = validImages;
          needsUpdate = true;
        }
      }
      
      if (needsUpdate) {
        await supabase.from('products').update(updates).eq('id', product.id);
      }
    }
  }
  
  return { removed, details };
}
