import type { Coupon, CouponInput, CouponValidationResult, CartItem } from '@/types';

export async function getCoupons(): Promise<Coupon[]> {
  try {
    const response = await fetch('/api/coupons');
    if (!response.ok) {
      throw new Error('Failed to fetch coupons');
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching coupons:', error);
    throw error;
  }
}

export async function getCouponByCode(code: string): Promise<Coupon | null> {
  try {
    const coupons = await getCoupons();
    return coupons.find(coupon => coupon.code.toLowerCase() === code.toLowerCase()) || null;
  } catch (error) {
    console.error('Error fetching coupon by code:', error);
    throw error;
  }
}

export async function addCoupon(couponData: CouponInput): Promise<Coupon> {
  try {
    const response = await fetch('/api/coupons', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(couponData),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to create coupon');
    }
    
    return data;
  } catch (error) {
    console.error('Error adding coupon:', error);
    throw error;
  }
}

export async function updateCoupon(id: string, couponData: Partial<CouponInput>): Promise<Coupon> {
  try {
    const response = await fetch(`/api/coupons/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(couponData),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to update coupon');
    }
    
    return data;
  } catch (error) {
    console.error('Error updating coupon:', error);
    throw error;
  }
}

export async function deleteCoupon(id: string): Promise<void> {
  try {
    const response = await fetch(`/api/coupons/${id}`, {
      method: 'DELETE',
    });
    
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to delete coupon');
    }
  } catch (error) {
    console.error('Error deleting coupon:', error);
    throw error;
  }
}

export async function validateCoupon(
  code: string, 
  cartItems: CartItem[], 
  subtotal: number
): Promise<CouponValidationResult> {
  try {
    const response = await fetch('/api/coupons/validate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code, cartItems, subtotal }),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to validate coupon');
    }
    
    return data;
  } catch (error) {
    console.error('Error validating coupon:', error);
    throw error;
  }
}

export async function incrementCouponUsage(couponId: string): Promise<void> {
  try {
    const response = await fetch(`/api/coupons/${couponId}/increment`, {
      method: 'POST',
    });
    
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to increment coupon usage');
    }
  } catch (error) {
    console.error('Error incrementing coupon usage:', error);
    throw error;
  }
}