# JazzCash Payment Integration Setup Guide

This guide will help you set up JazzCash payment gateway for accepting card payments (Visa, Mastercard, PayPak, etc.) on your BJ CLOTHING store.

## Prerequisites

1. A JazzCash Merchant Account
2. Access to JazzCash Merchant Portal
3. Your JazzCash Merchant ID, Password, and Integrity Salt

## Step 1: Register with JazzCash Sandbox

1. Visit [JazzCash Sandbox Portal](https://sandbox.jazzcash.com.pk/MerchantDashboard/Login)
2. Click "Get Started" and sign up for a free sandbox account
3. After signup, you'll receive an email with a registration link
4. Complete the registration form with your contact details
5. Once registered, log in to the sandbox dashboard
6. Generate your sandbox credentials:
   - Merchant ID
   - Password
   - Integrity Salt (HMAC hash key for secure hash generation)
7. Set your Return URL in the sandbox dashboard (e.g., `http://localhost:3000/payment/callback` for testing)

**Note:** The sandbox allows you to test transactions without processing real payments. For production, you'll need to complete the full merchant registration process.

## Step 2: Configure Environment Variables

Add the following environment variables to your `.env.local` file:

```env
# JazzCash Configuration
JAZZCASH_MERCHANT_ID=your_merchant_id_here
JAZZCASH_PASSWORD=your_password_here
JAZZCASH_INTEGRITY_SALT=your_integrity_salt_here
JAZZCASH_RETURN_URL=https://yourdomain.com/payment/callback
JAZZCASH_PAYMENT_URL=https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform

# Base URL (for return URL generation)
NEXT_PUBLIC_BASE_URL=https://yourdomain.com
```

### For Testing (Sandbox)

Use JazzCash sandbox credentials from your sandbox dashboard:
- Sandbox URL: `https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform`
- Sandbox Portal: [https://sandbox.jazzcash.com.pk/MerchantDashboard/Login](https://sandbox.jazzcash.com.pk/MerchantDashboard/Login)
- Documentation: [https://sandbox.jazzcash.com.pk/SandboxDocumentation/](https://sandbox.jazzcash.com.pk/SandboxDocumentation/)
- Test credentials are generated in your sandbox dashboard after registration

### For Production

After successful sandbox testing, apply for a live merchant account:
1. Complete merchant verification (upload required documents)
2. Get approved by JazzCash
3. Receive production credentials
4. Use production URL: `https://payments.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform`

## Step 3: Database Schema

Make sure your `orders` table in Supabase includes the following columns:

```sql
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_intent_id TEXT;
```

## Step 4: Test the Integration

1. Start your development server:
   ```bash
   npm run dev
   ```

2. Go to checkout and select "Credit/Debit Card" payment method
3. Complete the order form
4. Click "Pay with Card"
5. You'll be redirected to JazzCash sandbox payment page
6. Use test card numbers from JazzCash sandbox documentation for testing
7. After payment, you'll be redirected back to `/payment/callback`

### Test Transaction Types

According to JazzCash documentation, you can test:
- **Card Payment**: Visa, Mastercard, PayPak
- **Mobile Account**: JazzCash wallet payments
- **Voucher Payment**: Voucher-based payments

The sandbox simulator generates predictable results based on your transaction request.

## Supported Payment Methods

JazzCash supports the following payment methods:
- ✅ Visa
- ✅ Mastercard
- ✅ PayPak
- ✅ UnionPay
- ✅ JazzCash Wallet

## Payment Flow

1. Customer selects "Credit/Debit Card" at checkout
2. Customer fills in shipping details
3. Customer clicks "Pay with Card"
4. Order is created with `payment_status: 'pending'`
5. Customer is redirected to JazzCash secure payment page
6. Customer completes payment on JazzCash
7. JazzCash redirects back to `/payment/callback`
8. Payment status is updated:
   - Success: `payment_status: 'paid'`, `status: 'Processing'`
   - Failed: `payment_status: 'failed'`, `status: 'Pending'`

## Troubleshooting

### Payment Not Redirecting

- Check that `JAZZCASH_RETURN_URL` is correctly set
- Ensure the return URL is accessible (not localhost in production)
- Verify all environment variables are set correctly

### Payment Hash Error

- Verify `JAZZCASH_INTEGRITY_SALT` is correct
- Check that the hash generation matches JazzCash documentation
- Ensure all payment parameters are included in the hash

### Order Status Not Updating

- Check browser console for errors
- Verify the callback page is accessible
- Check Supabase logs for database errors

## Security Notes

- ⚠️ Never commit your `.env.local` file to version control
- ⚠️ Keep your JazzCash credentials secure
- ⚠️ Use HTTPS in production
- ⚠️ Verify payment responses server-side (webhook recommended for production)

## Production Checklist

Before going live:

- [ ] Switch to production JazzCash URL
- [ ] Update all environment variables with production credentials
- [ ] Test with real card (small amount)
- [ ] Set up webhook for payment verification (recommended)
- [ ] Configure proper error handling and logging
- [ ] Test payment cancellation flow
- [ ] Test payment failure scenarios

## Integration Modes

JazzCash supports multiple integration modes (we're using HTTP POST Page Redirection):

1. **HTTP POST (Page Redirection)** ✅ - Currently implemented
   - Redirects customer to JazzCash payment page
   - Simple to implement
   - No PCI compliance required (JazzCash handles card data)

2. **API Integration** - Direct API calls
   - More control over payment flow
   - Requires PCI compliance

3. **Hosted Payment Checkout** - Embedded checkout
   - Seamless user experience
   - Customizable to match your site

4. **Mobile SDK** - For mobile apps

## Response Codes

JazzCash returns the following response codes:
- `000` = Transaction Successful
- `001` = Transaction Failed
- `002` = Transaction Cancelled

## Support

For JazzCash integration issues:
- **Sandbox Documentation**: [https://sandbox.jazzcash.com.pk/SandboxDocumentation/](https://sandbox.jazzcash.com.pk/SandboxDocumentation/)
- **Sandbox Portal**: [https://sandbox.jazzcash.com.pk/MerchantDashboard/Login](https://sandbox.jazzcash.com.pk/MerchantDashboard/Login)
- JazzCash Support: [support@jazzcash.com.pk](mailto:support@jazzcash.com.pk)
- Production Portal: [https://www.jazzcash.com.pk/business/merchant-portal/](https://www.jazzcash.com.pk/business/merchant-portal/)

For code-related issues, check the console logs and Supabase logs for detailed error messages.

