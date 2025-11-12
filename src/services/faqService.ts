'use server';

import type { FAQ, FAQInput } from '@/types';
import { getSupabaseServer } from '@/lib/supabase';
import { toCamelCase, convertDates } from '@/lib/supabase-data-service';

export async function getFaqs(): Promise<FAQ[]> {
  console.log("[SUPABASE] Fetching FAQs...");
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('faqs')
    .select('*')
    .order('order_index', { ascending: true });
  
  if (error) {
    console.error(`[SUPABASE] Error fetching FAQs:`, error);
    return [];
  }
  
  const faqs = (data || []).map(faq => {
    const converted = convertDates(toCamelCase(faq));
    return {
      ...converted,
      order: converted.orderIndex || 0,
    } as FAQ;
  });
  
  return faqs.sort((a, b) => (a.order || 0) - (b.order || 0));
}

export async function addFaq(faqData: FAQInput): Promise<FAQ> {
  console.log(`[SUPABASE] Adding FAQ:`, faqData);
  const supabase = getSupabaseServer();
  
  // Get current max order_index
  const { data: existingFaqs } = await supabase
    .from('faqs')
    .select('order_index')
    .order('order_index', { ascending: false })
    .limit(1);
  
  const maxOrder = existingFaqs && existingFaqs.length > 0 ? (existingFaqs[0].order_index || 0) + 1 : 0;
  
  const dbData: any = {
    question: faqData.question,
    answer: faqData.answer,
    order_index: faqData.order ?? maxOrder,
  };
  
  const { data: newFaq, error } = await supabase
    .from('faqs')
    .insert(dbData)
    .select()
    .single();
  
  if (error || !newFaq) {
    console.error(`[SUPABASE] Error adding FAQ:`, error);
    throw new Error(`Failed to add FAQ: ${error?.message || 'Unknown error'}`);
  }
  
  const converted = convertDates(toCamelCase(newFaq));
  return {
    ...converted,
    order: converted.orderIndex || 0,
  } as FAQ;
}

export async function updateFaq(faqId: string, faqData: Partial<FAQInput>): Promise<FAQ> {
  console.log(`[SUPABASE] Updating FAQ: ${faqId}`, faqData);
  const supabase = getSupabaseServer();
  
  const updateData: any = {};
  
  if (faqData.question !== undefined) updateData.question = faqData.question;
  if (faqData.answer !== undefined) updateData.answer = faqData.answer;
  if (faqData.order !== undefined) updateData.order_index = faqData.order;
  
  updateData.updated_at = new Date().toISOString();
  
  const { data: updatedFaq, error } = await supabase
    .from('faqs')
    .update(updateData)
    .eq('id', faqId)
    .select()
    .single();
  
  if (error || !updatedFaq) {
    console.error(`[SUPABASE] Error updating FAQ:`, error);
    throw new Error(`Failed to update FAQ: ${error?.message || 'Unknown error'}`);
  }
  
  const converted = convertDates(toCamelCase(updatedFaq));
  return {
    ...converted,
    order: converted.orderIndex || 0,
  } as FAQ;
}

export async function deleteFaq(faqId: string): Promise<void> {
  console.log(`[SUPABASE] Deleting FAQ: ${faqId}`);
  const supabase = getSupabaseServer();
  
  const { error } = await supabase
    .from('faqs')
    .delete()
    .eq('id', faqId);
  
  if (error) {
    console.error(`[SUPABASE] Error deleting FAQ:`, error);
    throw new Error(`Failed to delete FAQ: ${error.message}`);
  }
}
