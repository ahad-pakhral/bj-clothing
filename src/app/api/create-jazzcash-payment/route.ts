import { NextResponse } from 'next/server';
import CryptoJS from 'crypto-js';

// JazzCash Sandbox credentials (for demo/testing)
// Get these from: https://sandbox.jazzcash.com.pk/MerchantDashboard/Login
// Replace these with your actual credentials from JazzCash Merchant Portal
const JAZZCASH_MERCHANT_ID = process.env.JAZZCASH_MERCHANT_ID || 'MC12345';
const JAZZCASH_PASSWORD = process.env.JAZZCASH_PASSWORD || 'test123';
const JAZZCASH_INTEGRITY_SALT = process.env.JAZZCASH_INTEGRITY_SALT || 'test_salt_123';
const JAZZCASH_RETURN_URL = process.env.JAZZCASH_RETURN_URL || `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/payment/callback`;

// JazzCash Sandbox URL (from official documentation)
// Sandbox: https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform
// Production: https://payments.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform
const JAZZCASH_PAYMENT_URL = process.env.JAZZCASH_PAYMENT_URL || 'https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform';

export async function POST(request: Request) {
  try {
    const { amount, orderId, customerEmail, customerName } = await request.json();
    
    if (!amount || !orderId || !customerEmail || !customerName) {
      return NextResponse.json(
        { error: 'Missing required payment parameters' },
        { status: 400 }
      );
    }
    
    // JazzCash requires amount in paisa (multiply by 100)
    // Format: 875045 for Rs. 8,750.45
    const amountInPaisa = Math.round(amount * 100);
    
    // Generate transaction date/time in format: YYYYMMddHHmmss
    const now = new Date();
    const dateTime = now.toISOString().replace(/[^0-9]/g, '').slice(0, 14);
    
    // Generate expiry date/time (3 hours from now as per JazzCash recommendation)
    const expiryDate = new Date(now.getTime() + 3 * 60 * 60 * 1000)
      .toISOString()
      .replace(/[^0-9]/g, '')
      .slice(0, 14);
    
    // Generate unique transaction reference number: T + YYYYMMddHHmmss
    const pp_TxnRefNo = `T${dateTime}`;
    
    // Create integrity hash according to JazzCash documentation
    // Format: SALT&pp_Amount=...&pp_BillReference=...&...&SALT
    // All fields must be in alphabetical order (except SALT at start and end)
    const integrityString = `${JAZZCASH_INTEGRITY_SALT}&pp_Amount=${amountInPaisa}&pp_BillReference=${orderId}&pp_CustomerID=${customerEmail}&pp_Description=Order Payment&pp_IsRegisteredCustomer=No&pp_Language=EN&pp_MerchantID=${JAZZCASH_MERCHANT_ID}&pp_Password=${JAZZCASH_PASSWORD}&pp_ReturnURL=${encodeURIComponent(JAZZCASH_RETURN_URL)}&pp_SubMerchantID=&pp_TxnCurrency=PKR&pp_TxnDateTime=${dateTime}&pp_TxnExpiryDateTime=${expiryDate}&pp_TxnRefNo=${pp_TxnRefNo}&pp_TxnType=MPAY&pp_Version=1.1&ppmpf_1=1&ppmpf_2=2&ppmpf_3=3&ppmpf_4=4&ppmpf_5=5${JAZZCASH_INTEGRITY_SALT}`;
    
    // Generate SHA256 hash
    const integrityHash = CryptoJS.SHA256(integrityString).toString(CryptoJS.enc.Hex);
    
    const paymentData = {
      pp_Amount: amountInPaisa.toString(),
      pp_BillReference: orderId,
      pp_CustomerID: customerEmail,
      pp_CustomerEmail: customerEmail,
      pp_CustomerName: customerName,
      pp_Description: 'Order Payment',
      pp_IsRegisteredCustomer: 'No',
      pp_Language: 'EN',
      pp_MerchantID: JAZZCASH_MERCHANT_ID,
      pp_Password: JAZZCASH_PASSWORD,
      pp_ReturnURL: JAZZCASH_RETURN_URL,
      pp_SubMerchantID: '',
      pp_TxnCurrency: 'PKR',
      pp_TxnDateTime: dateTime,
      pp_TxnExpiryDateTime: expiryDate,
      pp_TxnRefNo: pp_TxnRefNo,
      pp_TxnType: 'MPAY',
      pp_Version: '1.1',
      ppmpf_1: '1',
      ppmpf_2: '2',
      ppmpf_3: '3',
      ppmpf_4: '4',
      ppmpf_5: '5',
      pp_SecureHash: integrityHash,
    };

    return NextResponse.json({ 
      paymentUrl: JAZZCASH_PAYMENT_URL,
      paymentData,
      orderId,
    });
  } catch (error: any) {
    console.error('JazzCash payment creation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create payment' },
      { status: 500 }
    );
  }
}

