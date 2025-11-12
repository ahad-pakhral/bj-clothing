import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabase';
import { toCamelCase, convertDates } from '@/lib/supabase-data-service';
import { withAdmin } from '@/lib/auth-middleware';
import { apiRateLimit } from '@/lib/rate-limit';
import { requireCSRF } from '@/lib/csrf';
import { addSecurityHeaders } from '@/lib/security-headers';
import type { Coupon, CouponInput } from '@/types';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const rateLimitResponse = apiRateLimit(request);
  if (rateLimitResponse) {
    return addSecurityHeaders(rateLimitResponse);
  }

  const csrfCheck = requireCSRF(request);
  if (!csrfCheck.valid) {
    return addSecurityHeaders(NextResponse.json(
      { success: false, error: csrfCheck.error || 'CSRF validation failed' },
      { status: 403 }
    ));
  }

  const handler = withAdmin(async (req, user) => {
    try {
      const couponData: Partial<CouponInput> = await req.json();
      const supabase = getSupabaseServer();
      
      // Check if coupon exists
      const { data: existing } = await supabase
        .from('coupons')
        .select('id')
        .eq('id', params.id)
        .single();
      
      if (!existing) {
        return NextResponse.json(
          { error: 'Coupon not found' },
          { status: 404 }
        );
      }

      // Check if code is being changed and if it conflicts
      if (couponData.code) {
        const { data: codeConflict } = await supabase
          .from('coupons')
          .select('id')
          .ilike('code', couponData.code)
          .neq('id', params.id)
          .single();
        
        if (codeConflict) {
          return NextResponse.json(
            { error: 'Coupon code already exists' },
            { status: 400 }
          );
        }
      }

      const updateData: any = {};
      if (couponData.code !== undefined) updateData.code = couponData.code;
      if (couponData.name !== undefined) updateData.name = couponData.name;
      if (couponData.description !== undefined) updateData.description = couponData.description;
      if (couponData.type !== undefined) updateData.type = couponData.type;
      if (couponData.value !== undefined) updateData.value = couponData.value;
      if (couponData.condition !== undefined) updateData.condition = couponData.condition;
      if (couponData.limit !== undefined) updateData.limit = couponData.limit;
      if (couponData.isActive !== undefined) updateData.is_active = couponData.isActive;
      
      updateData.updated_at = new Date().toISOString();

      const { data: updatedCoupon, error } = await supabase
        .from('coupons')
        .update(updateData)
        .eq('id', params.id)
        .select()
        .single();

      if (error || !updatedCoupon) {
        console.error('[SUPABASE] Error updating coupon:', error);
        return NextResponse.json(
          { error: 'Failed to update coupon' },
          { status: 500 }
        );
      }

      const converted = convertDates(toCamelCase(updatedCoupon));
      const response = NextResponse.json({
        ...converted,
        limit: converted.limit || {},
        condition: converted.condition || {},
      } as Coupon);
      return addSecurityHeaders(response);
    } catch (error) {
      console.error('Error updating coupon:', error);
      const response = NextResponse.json(
        { error: 'Failed to update coupon' },
        { status: 500 }
      );
      return addSecurityHeaders(response);
    }
  });

  return handler(request);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const rateLimitResponse = apiRateLimit(request);
  if (rateLimitResponse) {
    return addSecurityHeaders(rateLimitResponse);
  }

  const csrfCheck = requireCSRF(request);
  if (!csrfCheck.valid) {
    return addSecurityHeaders(NextResponse.json(
      { success: false, error: csrfCheck.error || 'CSRF validation failed' },
      { status: 403 }
    ));
  }

  const handler = withAdmin(async (req, user) => {
    try {
      const supabase = getSupabaseServer();
      
      const { error } = await supabase
        .from('coupons')
        .delete()
        .eq('id', params.id);

      if (error) {
        console.error('[SUPABASE] Error deleting coupon:', error);
        return NextResponse.json(
          { error: 'Failed to delete coupon' },
          { status: 500 }
        );
      }

      const response = NextResponse.json({ success: true });
      return addSecurityHeaders(response);
    } catch (error) {
      console.error('Error deleting coupon:', error);
      const response = NextResponse.json(
        { error: 'Failed to delete coupon' },
        { status: 500 }
      );
      return addSecurityHeaders(response);
    }
  });

  return handler(request);
}