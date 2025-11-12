import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabase';
import { apiRateLimit } from '@/lib/rate-limit';
import { addSecurityHeaders } from '@/lib/security-headers';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const rateLimitResponse = apiRateLimit(request);
  if (rateLimitResponse) {
    return addSecurityHeaders(rateLimitResponse);
  }

  try {
    const supabase = getSupabaseServer();
    
    // Get current coupon
    const { data: coupon, error: fetchError } = await supabase
      .from('coupons')
      .select('limit')
      .eq('id', params.id)
      .single();
    
    if (fetchError || !coupon) {
      return NextResponse.json(
        { error: 'Coupon not found' },
        { status: 404 }
      );
    }

    const limit = coupon.limit || {};
    if (limit.type === 'usage' || limit.type === 'both') {
      const currentUsage = (limit.currentUsage || 0) + 1;
      const updatedLimit = { ...limit, currentUsage };
      
      const { error: updateError } = await supabase
        .from('coupons')
        .update({ 
          limit: updatedLimit,
          updated_at: new Date().toISOString()
        })
        .eq('id', params.id);

      if (updateError) {
        console.error('[SUPABASE] Error incrementing coupon usage:', updateError);
        return NextResponse.json(
          { error: 'Failed to increment coupon usage' },
          { status: 500 }
        );
      }
    }

    const response = NextResponse.json({ success: true });
    return addSecurityHeaders(response);
  } catch (error) {
    console.error('Error incrementing coupon usage:', error);
    const response = NextResponse.json(
      { error: 'Failed to increment coupon usage' },
      { status: 500 }
    );
    return addSecurityHeaders(response);
  }
}