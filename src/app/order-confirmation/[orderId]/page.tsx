
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { CheckCircle, Package, Loader2, AlertTriangle, Ticket } from "lucide-react";
import { getOrderById } from '@/services/orderService';
import type { Order } from '@/types';
import { format } from 'date-fns';
import Image from 'next/image'; // For future item image display

export default function OrderConfirmationPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.orderId as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (orderId) {
      const fetchOrder = async () => {
        setLoading(true);
        setError(null);
        try {
          const fetchedOrder = await getOrderById(orderId);
          if (fetchedOrder) {
            setOrder(fetchedOrder);
          } else {
            setError("Order not found. It might have been an issue placing your order, or the ID is incorrect.");
          }
        } catch (err) {
          console.error("Error fetching order for confirmation page:", err);
          setError("Could not load your order details. Please contact support if this persists.");
        } finally {
          setLoading(false);
        }
      };
      fetchOrder();
    } else {
      setError("No order ID provided.");
      setLoading(false);
      // Optionally redirect if no order ID
      // router.push('/'); 
    }
  }, [orderId, router]);

  if (loading) {
    return (
      <PageWrapper>
        <div className="container py-6 md:py-12 flex justify-center items-center min-h-[calc(100vh-200px)]">
          <Card className="w-full max-w-lg text-center">
            <CardHeader>
              <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary mb-4" />
              <CardTitle className="font-headline text-2xl text-primary">Loading Your Order Confirmation...</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Please wait a moment.</p>
            </CardContent>
          </Card>
        </div>
      </PageWrapper>
    );
  }

  if (error) {
    return (
      <PageWrapper>
        <div className="container py-6 md:py-12 flex justify-center items-center min-h-[calc(100vh-200px)]">
          <Card className="w-full max-w-lg text-center border-destructive">
            <CardHeader>
              <AlertTriangle className="mx-auto h-12 w-12 text-destructive mb-4" />
              <CardTitle className="font-headline text-2xl text-destructive">Error Loading Order</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">{error}</p>
            </CardContent>
            <CardFooter>
              <Button asChild className="w-full">
                <Link href="/">Go to Homepage</Link>
              </Button>
            </CardFooter>
          </Card>
        </div>
      </PageWrapper>
    );
  }
  
  if (!order) { // Should be caught by error state, but as a fallback
     return (
      <PageWrapper>
        <div className="container py-6 md:py-12 text-center">
          <p>Order details could not be loaded. Please try again or contact support.</p>
        </div>
      </PageWrapper>
    );
  }


  return (
    <PageWrapper>
      <div className="container py-4 md:py-8 lg:py-12">
        <Card className="w-full max-w-2xl mx-auto shadow-xl border-primary/20">
          <CardHeader className="text-center">
            <CheckCircle className="mx-auto h-16 w-16 text-green-500 mb-4" />
            <CardTitle className="font-headline text-3xl md:text-4xl text-primary">Thank You For Your Order!</CardTitle>
            <CardDescription className="text-lg">
              Your order <span className="font-semibold text-foreground">#{order.id.substring(0,8)}...</span> has been placed successfully.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-center text-muted-foreground">
              An email confirmation with your order details has been sent to <span className="font-medium text-foreground">{order.customerEmail}</span>.
            </p>
            
            <Separator />

            <div>
              <h3 className="font-semibold text-xl mb-3 text-primary font-headline">Order Summary</h3>
              <div className="space-y-2">
                {order.items.map((item, index) => (
                  <div key={index} className="flex justify-between items-center text-sm p-2 bg-muted/20 rounded-md">
                    <div>
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                    </div>
                    <p className="font-medium">PKR {(item.price * item.quantity).toLocaleString()}</p>
                  </div>
                ))}
              </div>
              <Separator className="my-3"/>
              <div className="space-y-1 text-sm">
                 <div className="flex justify-between items-center">
                    <p className="text-muted-foreground">Subtotal:</p>
                    <p>PKR {order.subtotal.toLocaleString()}</p>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className="text-muted-foreground">Shipping:</p>
                    <p>PKR {order.shippingCost.toLocaleString()}</p>
                  </div>
              </div>
              <div className="flex justify-between items-center text-lg font-bold pt-3 mt-3 border-t">
                <span>Total:</span>
                <span>PKR {order.totalAmount.toLocaleString()}</span>
              </div>
            </div>

            <Separator />

            <div>
              <h3 className="font-semibold text-xl mb-2 text-primary font-headline">Shipping Details</h3>
              <p className="text-sm font-medium">{order.customerName}</p>
              <p className="text-sm text-muted-foreground">{order.shippingAddress.street}</p>
              <p className="text-sm text-muted-foreground">{order.shippingAddress.city}, {order.shippingAddress.postalCode}</p>
              <p className="text-sm text-muted-foreground">{order.shippingAddress.country}</p>
              {order.customerPhone && <p className="text-sm text-muted-foreground">Phone: {order.customerPhone}</p>}
            </div>
            
            {order.orderNotes && (
                <>
                    <Separator />
                    <div>
                        <h3 className="font-semibold text-xl mb-2 text-primary font-headline">Order Notes</h3>
                        <p className="text-sm text-muted-foreground whitespace-pre-line">{order.orderNotes}</p>
                    </div>
                </>
            )}


          </CardContent>
          <CardFooter className="flex flex-col sm:flex-row justify-center gap-3 pt-6">
            <Button asChild className="w-full sm:w-auto">
              <Link href="/shop">Continue Shopping <Package className="ml-2 h-4 w-4"/></Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </PageWrapper>
  );
}
