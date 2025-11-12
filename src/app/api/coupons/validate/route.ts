import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabase';
import { toCamelCase, convertDates } from '@/lib/supabase-data-service';
import { apiRateLimit } from '@/lib/rate-limit';
import { addSecurityHeaders } from '@/lib/security-headers';
import type { Coupon, CouponValidationResult, CartItem } from '@/types';

export async function POST(request: NextRequest) {
  const rateLimitResponse = apiRateLimit(request);
  if (rateLimitResponse) {
    return addSecurityHeaders(rateLimitResponse);
  }

  try {
    const { code, cartItems, subtotal }: { 
      code: string; 
      cartItems: CartItem[]; 
      subtotal: number 
    } = await request.json();

    const supabase = getSupabaseServer();
    const { data: couponData, error } = await supabase
      .from('coupons')
      .select('*')
      .ilike('code', code)
      .single();

    if (error || !couponData) {
      const response = NextResponse.json({
        isValid: false,
        error: 'Invalid coupon code'
      } as CouponValidationResult);
      return addSecurityHeaders(response);
    }

    const coupon = {
      ...convertDates(toCamelCase(couponData)),
      limit: couponData.limit || {},
      condition: couponData.condition || {},
    } as Coupon;

    if (!coupon.isActive) {
      return NextResponse.json({
        isValid: false,
        error: 'This coupon is not active'
      } as CouponValidationResult);
    }

    // Check time limits
    if (coupon.limit.type === 'time' || coupon.limit.type === 'both') {
      const now = new Date();
      if (coupon.limit.startDate && new Date(coupon.limit.startDate) > now) {
        return NextResponse.json({
          isValid: false,
          error: 'This coupon is not yet valid'
        } as CouponValidationResult);
      }
      if (coupon.limit.endDate && new Date(coupon.limit.endDate) < now) {
        return NextResponse.json({
          isValid: false,
          error: 'This coupon has expired'
        } as CouponValidationResult);
      }
    }

    // Check usage limits
    if (coupon.limit.type === 'usage' || coupon.limit.type === 'both') {
      if (coupon.limit.maxUsage && coupon.limit.currentUsage && coupon.limit.currentUsage >= coupon.limit.maxUsage) {
        return NextResponse.json({
          isValid: false,
          error: 'This coupon has reached its usage limit'
        } as CouponValidationResult);
      }
    }

    // Check conditions
    if (coupon.condition.type === 'minimum_amount') {
      if (coupon.condition.minimumAmount && subtotal < coupon.condition.minimumAmount) {
        return NextResponse.json({
          isValid: false,
          error: `Minimum order amount of PKR ${coupon.condition.minimumAmount.toLocaleString()} required`
        } as CouponValidationResult);
      }
    }

    if (coupon.condition.type === 'specific_products') {
      if (coupon.condition.productIds && coupon.condition.productIds.length > 0) {
        const hasRequiredProduct = cartItems.some(item => 
          coupon.condition.productIds!.includes(item.productId)
        );
        if (!hasRequiredProduct) {
          return NextResponse.json({
            isValid: false,
            error: 'This coupon is only valid for specific products not in your cart'
          } as CouponValidationResult);
        }
      }
    }

    // Calculate discount
    let discountAmount = 0;
    let shippingDiscount = 0;

    if (coupon.type === 'percentage') {
      discountAmount = Math.round(subtotal * (coupon.value / 100));
    } else if (coupon.type === 'fixed_amount') {
      discountAmount = Math.min(coupon.value, subtotal); // Don't exceed subtotal
    } else if (coupon.type === 'free_delivery') {
      shippingDiscount = 250; // Standard shipping cost
    }

    const response = NextResponse.json({
      isValid: true,
      coupon,
      discount: {
        amount: discountAmount,
        shippingDiscount
      }
    } as CouponValidationResult);
    return addSecurityHeaders(response);
  } catch (error) {
    console.error('Error validating coupon:', error);
    const response = NextResponse.json(
      { error: 'Failed to validate coupon' },
      { status: 500 }
    );
    return addSecurityHeaders(response);
  }
}