# JazzCash Integration Implementation Notes

This document contains implementation details based on the official JazzCash Sandbox Documentation.

## Official Documentation Reference

- **Sandbox Documentation**: https://sandbox.jazzcash.com.pk/SandboxDocumentation/
- **Sandbox Portal**: https://sandbox.jazzcash.com.pk/MerchantDashboard/Login

## Integration Method

We're using **HTTP POST (Page Redirection)** mode, which:
- Redirects customers to JazzCash's secure payment page
- Requires no PCI compliance (JazzCash handles all card data)
- Simple to implement and maintain
- Recommended for most e-commerce sites

## Required Fields

According to JazzCash documentation, the following fields are required for HTTP POST integration:

### Mandatory Fields:
- `pp_Version`: API version (we use "1.1")
- `pp_TxnType`: Transaction type (we use "MPAY" for payment)
- `pp_Language`: Language code (we use "EN")
- `pp_MerchantID`: Your merchant ID
- `pp_Password`: Your merchant password
- `pp_TxnRefNo`: Unique transaction reference (format: T + YYYYMMddHHmmss)
- `pp_Amount`: Amount in paisa (e.g., 875045 for Rs. 8,750.45)
- `pp_TxnCurrency`: Currency code (we use "PKR")
- `pp_TxnDateTime`: Transaction date/time (format: YYYYMMddHHmmss)
- `pp_BillReference`: Your order/bill reference number
- `pp_Description`: Transaction description
- `pp_TxnExpiryDateTime`: Transaction expiry (format: YYYYMMddHHmmss)
- `pp_ReturnURL`: URL to redirect after payment
- `pp_SecureHash`: SHA256 hash of all fields

### Optional Fields:
- `pp_CustomerID`: Customer identifier (we use email)
- `pp_CustomerEmail`: Customer email
- `pp_CustomerName`: Customer name
- `pp_IsRegisteredCustomer`: "Yes" or "No"
- `pp_SubMerchantID`: Sub-merchant ID (if applicable)
- `ppmpf_1` through `ppmpf_5`: Additional merchant parameters

## Hash Generation

The secure hash (`pp_SecureHash`) is generated using SHA256:

```
Hash String = SALT + "&" + (all fields in alphabetical order, joined with "&") + "&" + SALT
Secure Hash = SHA256(Hash String)
```

**Important**: 
- Fields must be in alphabetical order
- Return URL must be URL-encoded
- All values must match exactly what's sent in the form

## Payment URL

- **Sandbox**: `https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform`
- **Production**: `https://payments.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform`

## Response Handling

After payment, JazzCash redirects back to your `pp_ReturnURL` with the following parameters:

### Success Response (pp_ResponseCode = "000"):
- `pp_ResponseCode`: "000"
- `pp_ResponseMessage`: Success message
- `pp_TxnRefNo`: Transaction reference number
- `pp_BillReference`: Your order ID
- `pp_RetreivalReferenceNo`: Retrieval reference number (RRN)
- `pp_InstrToken`: Instrument token (for saved cards)

### Failed Response (pp_ResponseCode = "001"):
- `pp_ResponseCode`: "001"
- `pp_ResponseMessage`: Error message
- `pp_TxnRefNo`: Transaction reference number
- `pp_BillReference`: Your order ID

### Cancelled Response (pp_ResponseCode = "002"):
- `pp_ResponseCode`: "002"
- `pp_ResponseMessage`: Cancellation message
- `pp_TxnRefNo`: Transaction reference number
- `pp_BillReference`: Your order ID

## Supported Payment Types

According to JazzCash documentation:

1. **Card Payment**
   - Visa
   - Mastercard
   - PayPak
   - UnionPay

2. **Mobile Wallet**
   - JazzCash Wallet
   - EasyPaisa Wallet

3. **Over The Counter (OTC)**
   - Cash deposits at JazzCash agents

## Transaction Testing

The JazzCash sandbox provides a testing simulator that generates predictable results based on:
- Transaction request parameters
- Cart details
- Amount

You can test various scenarios:
- Successful payments
- Failed payments
- Cancelled payments
- Different card types

## Going Live Checklist

Before switching to production:

1. ✅ Complete merchant registration
2. ✅ Upload all required documents
3. ✅ Get merchant account approved
4. ✅ Receive production credentials
5. ✅ Update environment variables
6. ✅ Change payment URL to production
7. ✅ Test with small real transaction
8. ✅ Set up webhook/IPN (recommended)
9. ✅ Configure proper error handling
10. ✅ Set up monitoring and logging

## Security Best Practices

1. **Never expose credentials**: Keep Merchant ID, Password, and Salt in environment variables only
2. **Use HTTPS**: Always use HTTPS in production for return URLs
3. **Verify responses**: Always verify payment responses server-side
4. **Use webhooks**: Set up IPN webhooks for reliable payment confirmation
5. **Validate amounts**: Double-check amounts before and after payment
6. **Log transactions**: Keep logs of all payment attempts for auditing

## Common Issues

### Hash Mismatch
- Ensure all fields are in alphabetical order
- Check that Return URL is properly URL-encoded
- Verify Integrity Salt is correct
- Ensure no extra spaces or characters

### Payment Not Redirecting
- Verify Return URL is accessible
- Check that all required fields are present
- Ensure payment URL is correct (sandbox vs production)

### Response Not Received
- Check Return URL is publicly accessible
- Verify URL is correctly set in merchant dashboard
- Check for CORS issues (shouldn't be a problem with redirects)

## Additional Resources

- [JazzCash Sandbox Documentation](https://sandbox.jazzcash.com.pk/SandboxDocumentation/)
- [JazzCash Merchant Portal](https://www.jazzcash.com.pk/business/merchant-portal/)
- [JazzCash Support](mailto:support@jazzcash.com.pk)

