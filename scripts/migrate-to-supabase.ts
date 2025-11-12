/**
 * Migration Script: JSON to Supabase
 * 
 * This script migrates all data from JSON files to Supabase database.
 * Run with: npx tsx scripts/migrate-to-supabase.ts
 */

import { getSupabaseAdmin } from '@/lib/supabase';
import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

const dataDir = path.join(process.cwd(), 'src', 'data');

async function readJsonFile<T>(filename: string): Promise<T> {
  const filePath = path.join(dataDir, filename);
  const content = await fs.readFile(filePath, 'utf-8');
  return JSON.parse(content) as T;
}

async function migrateUsers() {
  console.log('📦 Migrating users...');
  const users = await readJsonFile<any[]>('users.json');
  const supabase = getSupabaseAdmin();
  
  for (const user of users) {
    const dbData: any = {
      id: user.id || randomUUID(),
      uid: user.uid || user.id,
      email: user.email,
      display_name: user.displayName,
      role: user.role || 'user',
      password_hash: user.passwordHash,
      preferences: user.preferences || {},
      created_at: user.createdAt || new Date().toISOString(),
      updated_at: user.updatedAt || new Date().toISOString(),
    };
    
    const { error } = await supabase
      .from('users')
      .upsert(dbData, { onConflict: 'id' });
    
    if (error) {
      console.error(`  ❌ Error migrating user ${user.email}:`, error.message);
    } else {
      console.log(`  ✅ Migrated user: ${user.email || user.id}`);
    }
  }
}

async function migrateCategories() {
  console.log('📦 Migrating categories...');
  const categories = await readJsonFile<any[]>('categories.json');
  const supabase = getSupabaseAdmin();
  
  for (const cat of categories) {
    const slug = cat.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const dbData: any = {
      id: cat.id || randomUUID(),
      name: cat.name,
      slug: slug,
      description: cat.description,
      image: cat.heroImage || cat.image || '',
      order_index: 0,
      created_at: cat.createdAt || new Date().toISOString(),
      updated_at: cat.updatedAt || new Date().toISOString(),
    };
    
    const { error } = await supabase
      .from('categories')
      .upsert(dbData, { onConflict: 'id' });
    
    if (error) {
      console.error(`  ❌ Error migrating category ${cat.name}:`, error.message);
    } else {
      console.log(`  ✅ Migrated category: ${cat.name}`);
    }
  }
}

async function migrateCollections() {
  console.log('📦 Migrating collections...');
  const collections = await readJsonFile<any[]>('collections.json');
  const supabase = getSupabaseAdmin();
  
  for (const col of collections) {
    const slug = col.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const dbData: any = {
      id: col.id || randomUUID(),
      name: col.name,
      slug: slug,
      description: col.description,
      image: col.heroImage || col.image || '',
      order_index: 0,
      created_at: col.createdAt || new Date().toISOString(),
      updated_at: col.updatedAt || new Date().toISOString(),
    };
    
    const { error } = await supabase
      .from('collections')
      .upsert(dbData, { onConflict: 'id' });
    
    if (error) {
      console.error(`  ❌ Error migrating collection ${col.name}:`, error.message);
    } else {
      console.log(`  ✅ Migrated collection: ${col.name}`);
    }
  }
}

async function migrateDrops() {
  console.log('📦 Migrating drops...');
  const drops = await readJsonFile<any[]>('drops.json');
  const supabase = getSupabaseAdmin();
  
  for (const drop of drops) {
    const slug = drop.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const dbData: any = {
      id: drop.id || randomUUID(),
      name: drop.name,
      slug: slug,
      description: drop.description,
      image: drop.heroImage || drop.image || '',
      is_active: drop.status === 'published' || drop.isFeatured || true,
      start_date: drop.startDate ? new Date(drop.startDate).toISOString() : null,
      end_date: drop.endDate ? new Date(drop.endDate).toISOString() : null,
      created_at: drop.createdAt || new Date().toISOString(),
      updated_at: drop.updatedAt || new Date().toISOString(),
    };
    
    const { error } = await supabase
      .from('drops')
      .upsert(dbData, { onConflict: 'id' });
    
    if (error) {
      console.error(`  ❌ Error migrating drop ${drop.name}:`, error.message);
    } else {
      console.log(`  ✅ Migrated drop: ${drop.name}`);
    }
  }
}

async function migrateProducts() {
  console.log('📦 Migrating products...');
  const products = await readJsonFile<any[]>('products.json');
  const supabase = getSupabaseAdmin();
  
  for (const product of products) {
    const dbData: any = {
      id: product.id || randomUUID(),
      name: product.name,
      name_lowercase: product.name_lowercase || product.name.toLowerCase(),
      name_keywords: product.name_keywords || [],
      price: product.price,
      original_price: product.originalPrice || null,
      image: product.image || '',
      images: product.images || [],
      category_id: product.categoryId || null,
      collection_id: product.collectionId || null,
      drop_id: product.dropId || null,
      rating: product.rating || null,
      materials: product.materials || [],
      occasion: product.occasion || null,
      description: product.description || null,
      available_colors: product.availableColors || [],
      available_sizes: product.availableSizes || [],
      variants: product.variants || [],
      status: product.status || 'published',
      created_at: product.createdAt || new Date().toISOString(),
      updated_at: product.updatedAt || new Date().toISOString(),
    };
    
    const { error } = await supabase
      .from('products')
      .upsert(dbData, { onConflict: 'id' });
    
    if (error) {
      console.error(`  ❌ Error migrating product ${product.name}:`, error.message);
    } else {
      console.log(`  ✅ Migrated product: ${product.name}`);
    }
  }
}

async function migrateOrders() {
  console.log('📦 Migrating orders...');
  const orders = await readJsonFile<any[]>('orders.json');
  const supabase = getSupabaseAdmin();
  
  for (const order of orders) {
    const dbData: any = {
      id: order.id || randomUUID(),
      user_id: order.userId || null,
      customer_name: order.customerName,
      customer_email: order.customerEmail,
      customer_phone: order.customerPhone || null,
      date: order.date || order.createdAt || new Date().toISOString(),
      subtotal: order.subtotal,
      shipping_cost: order.shippingCost || 0,
      coupon_discount: order.couponDiscount || 0,
      coupon_code: order.couponCode || null,
      shipping_discount: order.shippingDiscount || 0,
      total_amount: order.totalAmount,
      status: order.status || 'Pending',
      items: order.items || [],
      shipping_address: order.shippingAddress || {},
      order_notes: order.orderNotes || null,
      courier_details: order.courierDetails || null,
      created_at: order.createdAt || new Date().toISOString(),
      updated_at: order.updatedAt || new Date().toISOString(),
    };
    
    const { error } = await supabase
      .from('orders')
      .upsert(dbData, { onConflict: 'id' });
    
    if (error) {
      console.error(`  ❌ Error migrating order ${order.id}:`, error.message);
    } else {
      console.log(`  ✅ Migrated order: ${order.id}`);
    }
  }
}

async function migrateCoupons() {
  console.log('📦 Migrating coupons...');
  const coupons = await readJsonFile<any[]>('coupons.json');
  const supabase = getSupabaseAdmin();
  
  for (const coupon of coupons) {
    const dbData: any = {
      id: coupon.id || randomUUID(),
      code: coupon.code,
      name: coupon.name,
      description: coupon.description || null,
      type: coupon.type,
      value: coupon.value,
      condition: coupon.condition || {},
      limit: coupon.limit || { type: 'none' },
      is_active: coupon.isActive !== false,
      created_at: coupon.createdAt || new Date().toISOString(),
      updated_at: coupon.updatedAt || new Date().toISOString(),
    };
    
    const { error } = await supabase
      .from('coupons')
      .upsert(dbData, { onConflict: 'id' });
    
    if (error) {
      console.error(`  ❌ Error migrating coupon ${coupon.code}:`, error.message);
    } else {
      console.log(`  ✅ Migrated coupon: ${coupon.code}`);
    }
  }
}

async function migrateFAQs() {
  console.log('📦 Migrating FAQs...');
  const faqs = await readJsonFile<any[]>('faqs.json');
  const supabase = getSupabaseAdmin();
  
  for (const faq of faqs) {
    const dbData: any = {
      id: faq.id || randomUUID(),
      question: faq.question,
      answer: faq.answer,
      order_index: faq.order || faq.orderIndex || 0,
      created_at: faq.createdAt || new Date().toISOString(),
      updated_at: faq.updatedAt || new Date().toISOString(),
    };
    
    const { error } = await supabase
      .from('faqs')
      .upsert(dbData, { onConflict: 'id' });
    
    if (error) {
      console.error(`  ❌ Error migrating FAQ:`, error.message);
    } else {
      console.log(`  ✅ Migrated FAQ: ${faq.question.substring(0, 50)}...`);
    }
  }
}

async function migrateReviews() {
  console.log('📦 Migrating reviews...');
  const reviews = await readJsonFile<any[]>('reviews.json');
  const supabase = getSupabaseAdmin();
  
  for (const review of reviews) {
    const dbData: any = {
      id: review.id || randomUUID(),
      product_id: review.productId,
      user_name: review.userName,
      rating: review.rating,
      comment: review.comment || null,
      created_at: review.createdAt || new Date().toISOString(),
    };
    
    const { error } = await supabase
      .from('reviews')
      .upsert(dbData, { onConflict: 'id' });
    
    if (error) {
      console.error(`  ❌ Error migrating review:`, error.message);
    } else {
      console.log(`  ✅ Migrated review for product ${review.productId}`);
    }
  }
}

async function migrateSettings() {
  console.log('📦 Migrating settings...');
  const settings = await readJsonFile<any>('settings.json');
  const supabase = getSupabaseAdmin();
  
  // Migrate homepage config
  if (settings.homepageConfig) {
    const { error: homeError } = await supabase
      .from('settings')
      .upsert({
        key: 'homepageConfig',
        value: settings.homepageConfig,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'key' });
    
    if (homeError) {
      console.error(`  ❌ Error migrating homepage config:`, homeError.message);
    } else {
      console.log(`  ✅ Migrated homepage config`);
    }
  }
  
  // Migrate site settings
  if (settings.siteSettings) {
    const { error: siteError } = await supabase
      .from('settings')
      .upsert({
        key: 'siteSettings',
        value: settings.siteSettings,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'key' });
    
    if (siteError) {
      console.error(`  ❌ Error migrating site settings:`, siteError.message);
    } else {
      console.log(`  ✅ Migrated site settings`);
    }
  }
}

async function main() {
  console.log('🚀 Starting migration to Supabase...\n');
  
  try {
    await migrateUsers();
    await migrateCategories();
    await migrateCollections();
    await migrateDrops();
    await migrateProducts();
    await migrateOrders();
    await migrateCoupons();
    await migrateFAQs();
    await migrateReviews();
    await migrateSettings();
    
    console.log('\n✅ Migration completed successfully!');
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
}

main();

