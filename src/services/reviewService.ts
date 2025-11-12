'use server';

import type { Review, ReviewInput, Order } from '@/types';
import { getSupabaseServer } from '@/lib/supabase';
import { toCamelCase, convertDates } from '@/lib/supabase-data-service';

export async function getReviewsByProductId(productId: string): Promise<Review[]> {
  console.log(`[SUPABASE] Fetching reviews for product ID: ${productId}`);
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('product_id', productId)
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error(`[SUPABASE] Error fetching reviews:`, error);
    return [];
  }
  
  const reviews = (data || []).map(review => {
    const converted = convertDates(toCamelCase(review));
    return {
      ...converted,
      productId: converted.productId || productId,
      displayName: converted.userName || converted.displayName || '',
      text: converted.comment || converted.text || '',
      userId: converted.userId || '',
    } as Review;
  });
  
  return reviews;
}

export async function getAllReviews(): Promise<Review[]> {
  console.log("[SUPABASE] Fetching all reviews...");
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error(`[SUPABASE] Error fetching reviews:`, error);
    return [];
  }
  
  return (data || []).map(review => {
    const converted = convertDates(toCamelCase(review));
    return {
      ...converted,
      displayName: converted.userName || converted.displayName || '',
      text: converted.comment || converted.text || '',
      userId: converted.userId || '',
    } as Review;
  });
}

export async function addReview(reviewData: ReviewInput): Promise<Review> {
  console.log(`[SUPABASE] Adding review:`, reviewData);
  const supabase = getSupabaseServer();
  
  const dbData: any = {
    product_id: reviewData.productId,
    user_name: reviewData.userName,
    rating: reviewData.rating,
    comment: reviewData.comment,
  };
  
  const { data: newReview, error } = await supabase
    .from('reviews')
    .insert(dbData)
    .select()
    .single();
  
  if (error || !newReview) {
    console.error(`[SUPABASE] Error adding review:`, error);
    throw new Error(`Failed to add review: ${error?.message || 'Unknown error'}`);
  }
  
  const converted = convertDates(toCamelCase(newReview));
  return {
    ...converted,
    productId: converted.productId || reviewData.productId,
    userName: converted.userName,
  } as Review;
}

export async function hasUserPurchasedProduct(userId: string, productId: string): Promise<boolean> {
  console.log(`[SUPABASE] Checking if user ${userId} purchased product ${productId}`);
  const supabase = getSupabaseServer();
  
  try {
    const { data: orders, error } = await supabase
      .from('orders')
      .select('id, items, status')
      .eq('user_id', userId)
      .eq('status', 'Delivered');
    
    if (error) {
      console.error(`[SUPABASE] Error checking purchase history:`, error);
      return false;
    }
    
    if (!orders || orders.length === 0) {
      return false;
    }
    
    // Check if any delivered order contains the product
    for (const order of orders) {
      if (order.items && Array.isArray(order.items)) {
        const hasPurchasedItem = order.items.some((item: any) => item.productId === productId);
        if (hasPurchasedItem) {
          console.log(`[SUPABASE] Purchase confirmed for user ${userId}, product ${productId} in order ${order.id}`);
          return true;
        }
      }
    }
    
    console.log(`[SUPABASE] No delivered purchase record found for user ${userId}, product ${productId}`);
    return false;
  } catch (error) {
    console.error(`[SUPABASE] Error checking purchase history:`, error);
    return false;
  }
}

export async function deleteReview(reviewId: string): Promise<void> {
  console.log(`[SUPABASE] Deleting review: ${reviewId}`);
  const supabase = getSupabaseServer();
  
  const { error } = await supabase
    .from('reviews')
    .delete()
    .eq('id', reviewId);
  
  if (error) {
    console.error(`[SUPABASE] Error deleting review:`, error);
    throw new Error(`Failed to delete review: ${error.message}`);
  }
}
