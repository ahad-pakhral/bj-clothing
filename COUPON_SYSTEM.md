# Coupon System Documentation

## Overview
The BJ CLOTHING coupon system provides comprehensive discount management with flexible conditions, limits, and discount types.

## Features

### Discount Types
1. **Percentage Discount** - Apply percentage-based discounts (e.g., 20% off)
2. **Fixed Amount Discount** - Apply fixed amount discounts (e.g., PKR 500 off)
3. **Free Delivery** - Eliminate shipping charges

### Conditions
1. **No Conditions** - Coupon applies to any order
2. **Minimum Amount** - Requires minimum order value
3. **Specific Products** - Only applies to specific product IDs

### Limits
1. **No Limits** - Unlimited usage
2. **Time Limit** - Valid between specific dates
3. **Usage Limit** - Maximum number of uses
4. **Both** - Combined time and usage limits

## Admin Management

### Creating Coupons
1. Navigate to Admin Dashboard → Coupons
2. Click "Add Coupon"
3. Fill in coupon details:
   - **Code**: Unique identifier (auto-uppercase)
   - **Name**: Display name for admin reference
   - **Description**: Optional description
   - **Type**: Choose discount type
   - **Value**: Percentage or amount (not required for free delivery)
   - **Conditions**: Set usage conditions
   - **Limits**: Configure time/usage restrictions
   - **Active Status**: Enable/disable coupon

### Managing Coupons
- **Edit**: Modify existing coupon details
- **Delete**: Permanently remove coupons
- **Activate/Deactivate**: Toggle coupon availability

## Customer Usage

### Applying Coupons
1. Add items to cart
2. Go to checkout page
3. Enter coupon code in the "Discount Coupon" section
4. Click "Apply"
5. Discount is automatically calculated and displayed

### Discount Display
- **Order Summary** shows:
  - Original subtotal
  - Coupon discount (if applicable)
  - Shipping cost (with strikethrough if free delivery applied)
  - Final total

## Technical Implementation

### Data Structure
```typescript
interface Coupon {
  id: string;
  code: string;
  name: string;
  description?: string;
  type: 'percentage' | 'fixed_amount' | 'free_delivery';
  value: number;
  condition: CouponCondition;
  limit: CouponLimit;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
```

### Validation Rules
1. **Code Uniqueness**: Each coupon code must be unique
2. **Active Status**: Only active coupons can be applied
3. **Time Validation**: Current date must be within valid range
4. **Usage Validation**: Current usage must not exceed maximum
5. **Condition Validation**: Order must meet specified conditions

### Integration Points
- **Checkout Flow**: Integrated into checkout process
- **Order Storage**: Coupon information saved with orders
- **Usage Tracking**: Automatic increment of usage counter
- **Admin Dashboard**: Full CRUD operations

## Sample Coupons

### WELCOME20
- **Type**: 20% percentage discount
- **Condition**: Minimum order of PKR 2,000
- **Limit**: Valid until Dec 31, 2024, max 100 uses

### FREESHIP
- **Type**: Free delivery
- **Condition**: Minimum order of PKR 1,500  
- **Limit**: Valid until June 30, 2024

### SAVE500
- **Type**: PKR 500 fixed discount
- **Condition**: Minimum order of PKR 5,000
- **Limit**: Maximum 50 uses

## Error Handling
- Invalid coupon codes show appropriate error messages
- Expired or usage-exceeded coupons display relevant warnings
- Condition failures explain minimum requirements
- Network errors are gracefully handled

## Security Considerations
- Coupon codes are case-insensitive but stored in uppercase
- Usage validation prevents over-application
- Server-side validation ensures data integrity
- Coupon usage is tracked and limited appropriately