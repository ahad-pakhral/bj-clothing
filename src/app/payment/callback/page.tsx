'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { updateOrderStatusService } from '@/services/orderService';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageWrapper } from '@/components/layout/PageWrapper';
import Link from 'next/link';

export default function PaymentCallbackPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<'loading' | 'success' | 'failed'>('loading');
  const [message, setMessage] = useState('');
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    const verifyPayment = async () => {
      const pp_ResponseCode = searchParams.get('pp_ResponseCode');
      const pp_TxnRefNo = searchParams.get('pp_TxnRefNo');
      const pp_BillReference = searchParams.get('pp_BillReference');
      const pp_Amount = searchParams.get('pp_Amount');
      const pp_ResponseMessage = searchParams.get('pp_ResponseMessage');
      
      if (pp_BillReference) {
        setOrderId(pp_BillReference);
      }
      
      // JazzCash response codes (from official documentation):
      // 000 = Transaction Successful
      // 001 = Transaction Failed
      // 002 = Transaction Cancelled
      if (pp_ResponseCode === '000' && pp_BillReference) {
        // Payment successful
        try {
          await updateOrderStatusService(pp_BillReference, 'Processing', undefined, 'paid', pp_TxnRefNo || undefined);
          setStatus('success');
          setMessage('Payment successful! Your order is being processed.');
        } catch (error) {
          console.error('Error updating order status:', error);
          setStatus('failed');
          setMessage('Payment verified but failed to update order. Please contact support with your order ID.');
        }
      } else {
        // Payment failed - update order payment status
        if (pp_BillReference) {
          try {
            await updateOrderStatusService(pp_BillReference, 'Pending', undefined, 'failed');
          } catch (error) {
            console.error('Error updating payment status:', error);
          }
        }
        setStatus('failed');
        const errorMsg = pp_ResponseMessage || 'Payment failed or was cancelled.';
        setMessage(errorMsg);
      }
    };

    verifyPayment();
  }, [searchParams]);

  if (status === 'loading') {
    return (
      <PageWrapper>
        <div className="container py-12 text-center">
          <Card className="max-w-md mx-auto">
            <CardContent className="pt-6">
              <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
              <p className="mt-4 text-muted-foreground">Verifying payment...</p>
            </CardContent>
          </Card>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="container py-12 text-center">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle className="flex flex-col items-center gap-4">
              {status === 'success' ? (
                <>
                  <CheckCircle className="h-16 w-16 text-green-500" />
                  <span className="text-2xl text-green-600">Payment Successful!</span>
                </>
              ) : (
                <>
                  <XCircle className="h-16 w-16 text-red-500" />
                  <span className="text-2xl text-red-600">Payment Failed</span>
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">{message}</p>
            {orderId && (
              <p className="text-sm text-muted-foreground">
                Order ID: <span className="font-mono">{orderId.substring(0, 8)}...</span>
              </p>
            )}
            <div className="flex gap-4 justify-center pt-4">
              {status === 'success' && orderId && (
                <Button asChild>
                  <Link href={`/order-confirmation/${orderId}`}>
                    View Order Details
                  </Link>
                </Button>
              )}
              <Button variant="outline" onClick={() => router.push('/')}>
                Return to Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageWrapper>
  );
}

