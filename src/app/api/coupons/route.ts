import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabase';
import { toCamelCase, convertDates } from '@/lib/supabase-data-service';
import { withAdmin } from '@/lib/auth-middleware';
import { apiRateLimit } from '@/lib/rate-limit';
import { requireCSRF } from '@/lib/csrf';
import { addSecurityHeaders } from '@/lib/security-headers';
import type { Coupon, CouponInput } from '@/types';
import { z } from 'zod';

export async function GET(request: NextRequest) {
  const rateLimitResponse = apiRateLimit(request);
  if (rateLimitResponse) {
    return addSecurityHeaders(rateLimitResponse);
  }

  try {
    const supabase = getSupabaseServer();
    const { data, error } = await supabase
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('[SUPABASE] Error fetching coupons:', error);
      return addSecurityHeaders(NextResponse.json(
        { error: 'Failed to fetch coupons' },
        { status: 500 }
      ));
    }
    
    const coupons = (data || []).map(coupon => {
      const converted = convertDates(toCamelCase(coupon));
      return {
        ...converted,
        limit: converted.limit || {},
        condition: converted.condition || {},
      } as Coupon;
    });
    
    const response = NextResponse.json(coupons);
    return addSecurityHeaders(response);
  } catch (error) {
    console.error('Error fetching coupons:', error);
    const response = NextResponse.json(
      { error: 'Failed to fetch coupons' },
      { status: 500 }
    );
    return addSecurityHeaders(response);
  }
}

export async function POST(request: NextRequest) {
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
      const couponData: CouponInput = await req.json();
      const supabase = getSupabaseServer();
      
      // Check if coupon code already exists
      const { data: existing } = await supabase
        .from('coupons')
        .select('id')
        .ilike('code', couponData.code)
        .single();
      
      if (existing) {
        return NextResponse.json(
          { error: 'Coupon code already exists' },
          { status: 400 }
        );
      }

      // Initialize current usage if needed
      const limit = couponData.limit || { type: 'none' };
      if (limit.type === 'usage' || limit.type === 'both') {
        limit.currentUsage = limit.currentUsage || 0;
      }

      const dbData: any = {
        code: couponData.code,
        name: couponData.name,
        description: couponData.description,
        type: couponData.type,
        value: couponData.value,
        condition: couponData.condition || {},
        limit: limit,
        is_active: couponData.isActive !== false,
      };

      const { data: newCoupon, error } = await supabase
        .from('coupons')
        .insert(dbData)
        .select()
        .single();

      if (error || !newCoupon) {
        console.error('[SUPABASE] Error creating coupon:', error);
        return NextResponse.json(
          { error: 'Failed to create coupon' },
          { status: 500 }
        );
      }

      const converted = convertDates(toCamelCase(newCoupon));
      const response = NextResponse.json({
        ...converted,
        limit: converted.limit || {},
        condition: converted.condition || {},
      } as Coupon, { status: 201 });
      return addSecurityHeaders(response);
    } catch (error) {
      console.error('Error creating coupon:', error);
      const response = NextResponse.json(
        { error: 'Failed to create coupon' },
        { status: 500 }
      );
      return addSecurityHeaders(response);
    }
  });

  return handler(request);
}