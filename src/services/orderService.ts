'use server';

import type { Order, OrderStatus, OrderSortOption, OrderFilters } from '@/types'; 
import { getSupabaseServer } from '@/lib/supabase';
import { toCamelCase, convertDates } from '@/lib/supabase-data-service';
import { updateStock } from './productService';

export async function getOrders(
  filters: OrderFilters,
  page: number = 1,
  pageSize: number = 10
): Promise<{ orders: Order[], totalPages: number }> {
  console.log(`[SUPABASE] Fetching orders with page: ${page}, pageSize: ${pageSize}, filters:`, filters);
  const supabase = getSupabaseServer();
  
  let query = supabase
    .from('orders')
    .select('*', { count: 'exact' });
  
  // Apply filters
  if (filters.searchTerm) {
    query = query.or(`id.ilike.%${filters.searchTerm}%,customer_name.ilike.%${filters.searchTerm}%,customer_email.ilike.%${filters.searchTerm}%`);
  }
  
  if (filters.status) {
    query = query.eq('status', filters.status);
  }
  
  // Sorting
  const sort = filters.sort || 'date-desc';
  const [field, order] = sort.split('-');
  const ascending = order === 'asc';
  
  if (field === 'date') {
    query = query.order('date', { ascending });
  } else if (field === 'total') {
    query = query.order('total_amount', { ascending });
  } else {
    query = query.order('created_at', { ascending: false });
  }
  
  // Pagination
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);
  
  const { data, error, count } = await query;
  
  if (error) {
    console.error(`[SUPABASE] Error fetching orders:`, error);
    return { orders: [], totalPages: 0 };
  }
  
  const orders = (data || []).map(order => convertDates(toCamelCase(order))) as Order[];
  const totalPages = Math.ceil((count || 0) / pageSize);
  
  return { orders, totalPages };
}

export async function addOrder(orderData: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Promise<Order> {
  console.log(`[SUPABASE] Adding order:`, orderData);
  const supabase = getSupabaseServer();
  
  const dbData: any = {
    user_id: orderData.userId,
    customer_name: orderData.customerName,
    customer_email: orderData.customerEmail,
    customer_phone: orderData.customerPhone,
    date: orderData.date || new Date().toISOString(),
    subtotal: orderData.subtotal,
    shipping_cost: orderData.shippingCost,
    coupon_discount: orderData.couponDiscount || 0,
    coupon_code: orderData.couponCode,
    shipping_discount: orderData.shippingDiscount || 0,
    total_amount: orderData.totalAmount,
    status: orderData.status || 'Pending',
    items: orderData.items,
    shipping_address: orderData.shippingAddress,
    order_notes: orderData.orderNotes,
    courier_details: orderData.courierDetails,
    payment_method: orderData.paymentMethod,
    payment_status: orderData.paymentStatus,
    payment_intent_id: orderData.paymentIntentId,
  };
  
  const { data: newOrder, error } = await supabase
    .from('orders')
    .insert(dbData)
    .select()
    .single();
  
  if (error || !newOrder) {
    console.error(`[SUPABASE] Error adding order:`, error);
    throw new Error(`Failed to add order: ${error?.message || 'Unknown error'}`);
  }
  
  // Decrement stock for each item in the order
  try {
    for (const item of orderData.items) {
      if (!item.variantId) {
        console.warn(`Order ${newOrder.id} item ${item.productName} is missing a variantId. Cannot update stock.`);
        continue;
      }
      await updateStock(item.productId, item.variantId, -item.quantity);
    }
  } catch (error) {
    console.error(`CRITICAL: Failed to update stock for order ${newOrder.id}. Order was placed, but stock may be inaccurate.`, error);
  }
  
  return convertDates(toCamelCase(newOrder)) as Order;
}

export async function updateOrderStatus(orderId: string, status: OrderStatus, courierDetails?: string, paymentStatus?: 'pending' | 'paid' | 'failed', paymentIntentId?: string): Promise<void> {
  console.log(`[SUPABASE] Updating order ${orderId} to status: ${status}`);
  const supabase = getSupabaseServer();
  
  const updateData: any = {
    status,
    updated_at: new Date().toISOString(),
  };
  
  if (status === 'Handed to Courier' && courierDetails) {
    updateData.courier_details = courierDetails;
  }
  
  if (paymentStatus !== undefined) {
    updateData.payment_status = paymentStatus;
  }
  
  if (paymentIntentId) {
    updateData.payment_intent_id = paymentIntentId;
  }
  
  const { error } = await supabase
    .from('orders')
    .update(updateData)
    .eq('id', orderId);
  
  if (error) {
    console.error(`[SUPABASE] Error updating order status:`, error);
    throw new Error(`Failed to update order status: ${error.message}`);
  }
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  console.log(`[SUPABASE] Fetching order by ID: ${orderId}`);
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .single();
  
  if (error || !data) {
    console.error(`[SUPABASE] Error fetching order:`, error);
    return null;
  }
  
  return convertDates(toCamelCase(data)) as Order;
}
