/**
 * Helper functions for exporting and importing data from Supabase
 */

import { getSupabaseAdmin } from './supabase';
import { toCamelCase, toSnakeCase, convertDates } from './supabase-data-service';

/**
 * Export all data from Supabase to JSON format (matching the old JSON file structure)
 */
export async function exportAllDataFromSupabase() {
  try {
    console.log('[EXPORT] Getting Supabase admin client...');
    const supabase = getSupabaseAdmin();
    console.log('[EXPORT] Supabase admin client created successfully');
    
    // Test the connection first
    console.log('[EXPORT] Testing Supabase connection...');
    const { data: testData, error: testError } = await supabase.from('users').select('id').limit(1);
    if (testError) {
      console.error('[EXPORT] Connection test failed:', testError);
      throw new Error(`Supabase connection test failed: ${testError.message}`);
    }
    console.log('[EXPORT] Connection test successful');
    
    console.log('[EXPORT] Starting data export from Supabase...');
    
    // Export all tables with better error handling
    const results = await Promise.allSettled([
      // Users
      supabase.from('users').select('*').then(({ data, error }) => {
        if (error) throw error;
        return (data || []).map(item => convertDates(toCamelCase(item)));
      }),
      
      // Categories
      supabase.from('categories').select('*').then(({ data, error }) => {
        if (error) throw error;
        return (data || []).map(item => convertDates(toCamelCase(item)));
      }),
      
      // Collections
      supabase.from('collections').select('*').then(({ data, error }) => {
        if (error) throw error;
        return (data || []).map(item => convertDates(toCamelCase(item)));
      }),
      
      // Drops
      supabase.from('drops').select('*').then(({ data, error }) => {
        if (error) throw error;
        return (data || []).map(item => convertDates(toCamelCase(item)));
      }),
      
      // Products
      supabase.from('products').select('*').then(({ data, error }) => {
        if (error) throw error;
        return (data || []).map(item => convertDates(toCamelCase(item)));
      }),
      
      // Orders
      supabase.from('orders').select('*').then(({ data, error }) => {
        if (error) throw error;
        return (data || []).map(item => convertDates(toCamelCase(item)));
      }),
      
      // Coupons
      supabase.from('coupons').select('*').then(({ data, error }) => {
        if (error) throw error;
        return (data || []).map(item => convertDates(toCamelCase(item)));
      }),
      
      // FAQs
      supabase.from('faqs').select('*').then(({ data, error }) => {
        if (error) throw error;
        return (data || []).map(item => convertDates(toCamelCase(item)));
      }),
      
      // Reviews
      supabase.from('reviews').select('*').then(({ data, error }) => {
        if (error) throw error;
        return (data || []).map(item => convertDates(toCamelCase(item)));
      }),
      
      // Settings
      supabase.from('settings').select('*').then(({ data, error }) => {
        if (error) throw error;
        const settingsMap: Record<string, any> = {};
        (data || []).forEach(item => {
          const camelCase = convertDates(toCamelCase(item));
          settingsMap[camelCase.key] = camelCase.value;
        });
        return settingsMap;
      }),
    ]);
  
  // Check for any failures (but allow partial exports)
  const errors: string[] = [];
  const tableNames = ['users', 'categories', 'collections', 'drops', 'products', 'orders', 'coupons', 'faqs', 'reviews', 'settings'];
  
  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      const tableName = tableNames[index];
      const error = result.reason;
      console.error(`[EXPORT] Failed to export ${tableName}:`, error);
      
      // Extract error message properly from Supabase error objects
      let errorMessage = 'Unknown error';
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (error && typeof error === 'object') {
        // Supabase errors often have a 'message' property
        if ('message' in error && typeof error.message === 'string') {
          errorMessage = error.message;
        } else if ('code' in error && 'details' in error) {
          errorMessage = `${error.code || 'Error'}: ${error.details || JSON.stringify(error)}`;
        } else {
          errorMessage = JSON.stringify(error);
        }
      } else {
        errorMessage = String(error);
      }
      
      errors.push(`${tableName}: ${errorMessage}`);
      console.error(`[EXPORT] ${tableName} error details:`, {
        message: errorMessage,
        error: error instanceof Error ? {
          name: error.name,
          stack: error.stack,
          message: error.message,
        } : (error && typeof error === 'object' ? JSON.stringify(error, null, 2) : error),
      });
    }
  });
  
  // Log warnings if some tables failed, but continue with successful ones
  if (errors.length > 0) {
    console.warn(`[EXPORT] Some tables failed to export: ${errors.join('; ')}. Continuing with successful exports...`);
  }
  
  // Only fail if ALL tables failed
  if (errors.length === results.length) {
    throw new Error(`Failed to export all tables: ${errors.join('; ')}`);
  }
  
  // Extract successful results
  const users = results[0].status === 'fulfilled' ? results[0].value : [];
  const categories = results[1].status === 'fulfilled' ? results[1].value : [];
  const collections = results[2].status === 'fulfilled' ? results[2].value : [];
  const drops = results[3].status === 'fulfilled' ? results[3].value : [];
  const products = results[4].status === 'fulfilled' ? results[4].value : [];
  const orders = results[5].status === 'fulfilled' ? results[5].value : [];
  const coupons = results[6].status === 'fulfilled' ? results[6].value : [];
  const faqs = results[7].status === 'fulfilled' ? results[7].value : [];
  const reviews = results[8].status === 'fulfilled' ? results[8].value : [];
  const settings = results[9].status === 'fulfilled' ? results[9].value : {};
  
  // Format settings to match old JSON structure
  // The keys in the database could be either 'homepage_config' (snake_case) or 'homepageConfig' (camelCase)
  const settingsFormatted = {
    homepageConfig: settings['homepage_config'] || settings.homepageConfig || {},
    siteSettings: settings['site_settings'] || settings.siteSettings || {},
  };
  
  console.log('[EXPORT] Successfully exported all data:', {
    users: users.length,
    categories: categories.length,
    collections: collections.length,
    drops: drops.length,
    products: products.length,
    orders: orders.length,
    coupons: coupons.length,
    faqs: faqs.length,
    reviews: reviews.length,
    hasSettings: !!settingsFormatted,
  });
  
  return {
    users,
    categories,
    collections,
    drops,
    products,
    orders,
    coupons,
    faqs,
    reviews,
    settings: settingsFormatted,
  };
  } catch (error) {
    console.error('[EXPORT] Error exporting data from Supabase:', error);
    const errorDetails = error instanceof Error ? {
      message: error.message,
      stack: error.stack,
      name: error.name,
    } : { message: String(error) };
    console.error('[EXPORT] Error details:', errorDetails);
    throw new Error(`Failed to export data: ${errorDetails.message}`);
  }
}

/**
 * Import data from JSON format to Supabase
 */
export async function importDataToSupabase(data: {
  users?: any[];
  categories?: any[];
  collections?: any[];
  drops?: any[];
  products?: any[];
  orders?: any[];
  coupons?: any[];
  faqs?: any[];
  reviews?: any[];
  settings?: any;
}) {
  const supabase = getSupabaseAdmin();
  const results: Record<string, { imported: number; errors: string[] }> = {};
  
  // Helper to handle batch inserts
  async function batchInsert(table: string, items: any[], transformFn: (item: any) => any) {
    const errors: string[] = [];
    let imported = 0;
    
    if (!items || items.length === 0) {
      return { imported: 0, errors: [] };
    }
    
    // Transform items to snake_case
    const transformed = items.map(transformFn);
    
    // Insert in batches of 100
    const batchSize = 100;
    for (let i = 0; i < transformed.length; i += batchSize) {
      const batch = transformed.slice(i, i + batchSize);
      
      // For updates, we need to handle upserts differently per table
      // For now, we'll try to insert and handle conflicts
      const { data: inserted, error } = await supabase
        .from(table)
        .upsert(batch, { onConflict: 'id', ignoreDuplicates: false });
      
      if (error) {
        console.error(`Error importing ${table}:`, error);
        errors.push(`Batch ${Math.floor(i / batchSize) + 1}: ${error.message}`);
      } else {
        imported += batch.length;
      }
    }
    
    return { imported, errors };
  }
  
  // Import users
  if (data.users) {
    results.users = await batchInsert('users', data.users, (user) => {
      const dbData: any = toSnakeCase({
        id: user.id,
        uid: user.uid || user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role || 'user',
        passwordHash: user.passwordHash,
        preferences: user.preferences || {},
        createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : undefined,
        updatedAt: user.updatedAt ? new Date(user.updatedAt).toISOString() : undefined,
      });
      return dbData;
    });
  }
  
  // Import categories
  if (data.categories) {
    results.categories = await batchInsert('categories', data.categories, (cat) => {
      const dbData: any = toSnakeCase({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        image: cat.image || cat.heroImage,
        orderIndex: cat.orderIndex || 0,
        createdAt: cat.createdAt ? new Date(cat.createdAt).toISOString() : undefined,
        updatedAt: cat.updatedAt ? new Date(cat.updatedAt).toISOString() : undefined,
      });
      return dbData;
    });
  }
  
  // Import collections
  if (data.collections) {
    results.collections = await batchInsert('collections', data.collections, (col) => {
      const dbData: any = toSnakeCase({
        id: col.id,
        name: col.name,
        slug: col.slug,
        description: col.description,
        image: col.image || col.heroImage,
        orderIndex: col.orderIndex || 0,
        createdAt: col.createdAt ? new Date(col.createdAt).toISOString() : undefined,
        updatedAt: col.updatedAt ? new Date(col.updatedAt).toISOString() : undefined,
      });
      return dbData;
    });
  }
  
  // Import drops
  if (data.drops) {
    results.drops = await batchInsert('drops', data.drops, (drop) => {
      const dbData: any = toSnakeCase({
        id: drop.id,
        name: drop.name,
        slug: drop.slug,
        description: drop.description,
        image: drop.image || drop.heroImage,
        startDate: drop.startDate ? new Date(drop.startDate).toISOString() : null,
        endDate: drop.endDate ? new Date(drop.endDate).toISOString() : null,
        isActive: drop.isActive !== undefined ? drop.isActive : true,
        createdAt: drop.createdAt ? new Date(drop.createdAt).toISOString() : undefined,
        updatedAt: drop.updatedAt ? new Date(drop.updatedAt).toISOString() : undefined,
      });
      return dbData;
    });
  }
  
  // Import products
  if (data.products) {
    results.products = await batchInsert('products', data.products, (product) => {
      const dbData: any = toSnakeCase({
        id: product.id,
        name: product.name,
        nameLowercase: product.nameLowercase || product.name_lowercase || product.name.toLowerCase(),
        nameKeywords: product.nameKeywords || product.name_keywords || product.name.toLowerCase().split(' '),
        price: product.price,
        originalPrice: product.originalPrice,
        image: product.image,
        images: product.images || [],
        categoryId: product.categoryId,
        collectionId: product.collectionId,
        dropId: product.dropId,
        rating: product.rating,
        materials: product.materials || [],
        occasion: product.occasion,
        description: product.description,
        availableColors: product.availableColors || [],
        availableSizes: product.availableSizes || [],
        variants: product.variants || [],
        status: product.status || 'published',
        createdAt: product.createdAt ? new Date(product.createdAt).toISOString() : undefined,
        updatedAt: product.updatedAt ? new Date(product.updatedAt).toISOString() : undefined,
      });
      return dbData;
    });
  }
  
  // Import orders
  if (data.orders) {
    results.orders = await batchInsert('orders', data.orders, (order) => {
      const dbData: any = toSnakeCase({
        id: order.id,
        userId: order.userId,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone,
        date: order.date ? new Date(order.date).toISOString() : new Date().toISOString(),
        subtotal: order.subtotal,
        shippingCost: order.shippingCost,
        couponDiscount: order.couponDiscount,
        couponCode: order.couponCode,
        shippingDiscount: order.shippingDiscount,
        totalAmount: order.totalAmount,
        status: order.status,
        items: order.items,
        shippingAddress: order.shippingAddress,
        orderNotes: order.orderNotes,
        courierDetails: order.courierDetails,
        createdAt: order.createdAt ? new Date(order.createdAt).toISOString() : undefined,
        updatedAt: order.updatedAt ? new Date(order.updatedAt).toISOString() : undefined,
      });
      return dbData;
    });
  }
  
  // Import coupons
  if (data.coupons) {
    results.coupons = await batchInsert('coupons', data.coupons, (coupon) => {
      const dbData: any = toSnakeCase({
        id: coupon.id,
        code: coupon.code,
        name: coupon.name,
        description: coupon.description,
        type: coupon.type,
        value: coupon.value,
        condition: coupon.condition || {},
        limit: coupon.limit || {},
        isActive: coupon.isActive,
        createdAt: coupon.createdAt ? new Date(coupon.createdAt).toISOString() : undefined,
        updatedAt: coupon.updatedAt ? new Date(coupon.updatedAt).toISOString() : undefined,
      });
      return dbData;
    });
  }
  
  // Import FAQs
  if (data.faqs) {
    results.faqs = await batchInsert('faqs', data.faqs, (faq) => {
      const dbData: any = toSnakeCase({
        id: faq.id,
        question: faq.question,
        answer: faq.answer,
        orderIndex: faq.orderIndex || faq.order || 0,
        createdAt: faq.createdAt ? new Date(faq.createdAt).toISOString() : undefined,
        updatedAt: faq.updatedAt ? new Date(faq.updatedAt).toISOString() : undefined,
      });
      return dbData;
    });
  }
  
  // Import reviews
  if (data.reviews) {
    results.reviews = await batchInsert('reviews', data.reviews, (review) => {
      const dbData: any = toSnakeCase({
        id: review.id,
        productId: review.productId,
        userName: review.userName,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt ? new Date(review.createdAt).toISOString() : undefined,
      });
      return dbData;
    });
  }
  
  // Import settings
  if (data.settings) {
    const settingsErrors: string[] = [];
    let settingsImported = 0;
    
    // Homepage config
    if (data.settings.homepageConfig) {
      const { error } = await supabase
        .from('settings')
        .upsert({
          key: 'homepage_config',
          value: data.settings.homepageConfig,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'key' });
      
      if (error) {
        settingsErrors.push(`homepage_config: ${error.message}`);
      } else {
        settingsImported++;
      }
    }
    
    // Site settings
    if (data.settings.siteSettings) {
      const { error } = await supabase
        .from('settings')
        .upsert({
          key: 'site_settings',
          value: data.settings.siteSettings,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'key' });
      
      if (error) {
        settingsErrors.push(`site_settings: ${error.message}`);
      } else {
        settingsImported++;
      }
    }
    
    results.settings = { imported: settingsImported, errors: settingsErrors };
  }
  
  return results;
}

