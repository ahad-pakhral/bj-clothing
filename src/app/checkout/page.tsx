
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useCartWishlist } from "@/hooks/use-cart-wishlist";
import { useToast } from "@/hooks/use-toast";
import type { Order, OrderItem, CheckoutFormValues, CouponValidationResult } from '@/types';
import { Loader2, ShoppingBag, Info, Ticket, Check, X } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import { addOrder } from '@/services/orderService';
import { validateCoupon, incrementCouponUsage } from '@/services/couponService';
import { format } from 'date-fns';

const checkoutFormSchemaBase = z.object({
  customerName: z.string().min(2, { message: "Name must be at least 2 characters." }),
  customerEmail: z.string().optional(), 
  customerPhone: z.string().min(10, { message: "Phone number must be at least 10 digits." }).optional().or(z.literal('')),
  shippingAddressStreet: z.string().min(5, { message: "Street address is required." }),
  shippingAddressCity: z.string().min(2, { message: "City is required." }),
  shippingAddressPostalCode: z.string().min(3, { message: "Postal code is required." }),
  shippingAddressCountry: z.string().min(2, { message: "Country is required." }),
  orderNotes: z.string().optional(),
});


export default function CheckoutPage() {
  const router = useRouter();
  const { cartItems, getCartTotal, clearCart } = useCartWishlist();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { currentUser: authContextUser, loading: authLoading } = useAuth();
  
  // Payment method state
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cod'>('card');
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  
  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [couponValidation, setCouponValidation] = useState<CouponValidationResult | null>(null);
  const [isCouponLoading, setIsCouponLoading] = useState(false);
  
  const checkoutFormSchema = useMemo(() => {
    return checkoutFormSchemaBase.superRefine((data, ctx) => {
      if (!authContextUser) { // Guest user
        if (!data.customerEmail?.trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Email is required for guest checkout.",
            path: ["customerEmail"],
          });
        } else if (!z.string().email().safeParse(data.customerEmail).success) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Invalid email address format.",
            path: ["customerEmail"],
          });
        }
      }
    });
  }, [authContextUser]);


  const { register, handleSubmit, formState: { errors }, setValue } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      shippingAddressStreet: '',
      shippingAddressCity: '',
      shippingAddressPostalCode: '',
      shippingAddressCountry: '',
      orderNotes: '',
    }
  });
  
  const subtotal = getCartTotal();
  const baseShippingCost = subtotal > 0 ? 250 : 0;
  
  // Calculate discounts
  const couponDiscount = couponValidation?.isValid ? couponValidation.discount?.amount || 0 : 0;
  const shippingDiscount = couponValidation?.isValid ? couponValidation.discount?.shippingDiscount || 0 : 0;
  const finalShippingCost = Math.max(0, baseShippingCost - shippingDiscount);
  const discountedSubtotal = Math.max(0, subtotal - couponDiscount);
  const total = discountedSubtotal + finalShippingCost;

  useEffect(() => {
    if (!authLoading && authContextUser) {
      setValue('customerName', authContextUser.displayName || '');
      setValue('customerEmail', authContextUser.email || ''); 
    } else if (!authLoading && !authContextUser) {
      setValue('customerName', '');
      setValue('customerEmail', ''); 
    }
  }, [authContextUser, authLoading, setValue]);

  const handleCouponValidation = async () => {
    if (!couponCode.trim()) {
      toast({ title: 'Please enter a coupon code', variant: 'destructive' });
      return;
    }

    setIsCouponLoading(true);
    try {
      const validation = await validateCoupon(couponCode.trim(), cartItems, subtotal);
      setCouponValidation(validation);
      
      if (validation.isValid) {
        toast({ 
          title: 'Coupon Applied!', 
          description: `You saved PKR ${(validation.discount?.amount || 0) + (validation.discount?.shippingDiscount || 0)}` 
        });
      } else {
        toast({ 
          title: 'Invalid Coupon', 
          description: validation.error, 
          variant: 'destructive' 
        });
      }
    } catch (error) {
      toast({ 
        title: 'Error', 
        description: 'Failed to validate coupon', 
        variant: 'destructive' 
      });
    } finally {
      setIsCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode('');
    setCouponValidation(null);
    toast({ title: 'Coupon removed' });
  };

  const handleCardPayment = async (orderId: string, customerEmail: string, customerName: string) => {
    setPaymentProcessing(true);
    try {
      const response = await fetch('/api/create-jazzcash-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: total,
          orderId: orderId,
          customerEmail: customerEmail,
          customerName: customerName,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to initiate payment');
      }

      const { paymentUrl, paymentData } = await response.json();
      
      // Create form and submit to JazzCash
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = paymentUrl;
      
      Object.entries(paymentData).forEach(([key, value]) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = key;
        input.value = value as string;
        form.appendChild(input);
      });
      
      document.body.appendChild(form);
      form.submit();
    } catch (error: any) {
      console.error('Payment error:', error);
      toast({ 
        title: 'Payment Error', 
        description: error.message || 'Failed to initiate payment. Please try again.',
        variant: 'destructive' 
      });
      setPaymentProcessing(false);
      setIsSubmitting(false);
    }
  };

  const onSubmit: SubmitHandler<CheckoutFormValues> = async (data) => {
    setIsSubmitting(true);

    if (cartItems.length === 0) {
      toast({ title: "Cart is Empty", description: "Please add items to your cart before checking out.", variant: "destructive" });
      router.push('/cart');
      setIsSubmitting(false);
      return;
    }
    
    const customerEmail = authContextUser?.email || data.customerEmail || '';
    if (!customerEmail) {
        toast({ title: "Email is missing", variant: "destructive" });
        setIsSubmitting(false);
        return;
    }

    try {
        const orderItems: OrderItem[] = cartItems.map(item => ({
          productId: item.productId,
          variantId: item.variantId,
          productName: item.name,
          variantName: item.variantName,
          quantity: item.quantity,
          price: item.price,
        }));

        const orderToCreate: Omit<Order, 'id' | 'createdAt' | 'updatedAt'> = {
            userId: authContextUser?.id || null,
            customerName: data.customerName,
            customerEmail: customerEmail,
            customerPhone: data.customerPhone,
            date: new Date().toISOString(),
            subtotal,
            shippingCost: finalShippingCost,
            couponDiscount: couponDiscount,
            couponCode: couponValidation?.isValid ? couponValidation.coupon?.code : undefined,
            shippingDiscount: shippingDiscount,
            totalAmount: total,
            status: paymentMethod === 'card' ? 'Pending' : 'Pending',
            items: orderItems,
            shippingAddress: {
                street: data.shippingAddressStreet,
                city: data.shippingAddressCity,
                postalCode: data.shippingAddressPostalCode,
                country: data.shippingAddressCountry,
            },
            orderNotes: data.orderNotes || undefined,
            paymentMethod: paymentMethod,
            paymentStatus: paymentMethod === 'card' ? 'pending' : undefined,
        };

        const newOrder = await addOrder(orderToCreate);

        // Increment coupon usage if coupon was applied
        if (couponValidation?.isValid && couponValidation.coupon) {
          try {
            await incrementCouponUsage(couponValidation.coupon.id);
          } catch (error) {
            console.error('Failed to increment coupon usage:', error);
          }
        }

        // Handle payment based on method
        if (paymentMethod === 'card') {
          // Redirect to JazzCash payment
          await handleCardPayment(newOrder.id, customerEmail, data.customerName);
          return; // Don't clear cart or redirect yet - wait for payment callback
        } else {
          // Cash on Delivery - proceed normally
          toast({ title: "Order Placed Successfully!", description: `Your order ID: ${newOrder.id.substring(0,8)}...` });
          clearCart();
          router.push(`/order-confirmation/${newOrder.id}`);
        }

    } catch(e) {
        toast({ title: 'Error Placing Order', description: (e as Error).message, variant: 'destructive'});
    } finally {
        setIsSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <PageWrapper>
        <div className="container py-6 md:py-12 text-center">
          <Card className="max-w-md mx-auto"><CardHeader><Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" /><CardTitle>Loading...</CardTitle></CardHeader></Card>
        </div>
      </PageWrapper>
    )
  }


  if (cartItems.length === 0 && !isSubmitting) {
     return (
      <PageWrapper>
        <div className="container py-6 md:py-12 text-center">
          <Card className="max-w-md mx-auto">
            <CardHeader><ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground" /><CardTitle className="font-headline text-2xl text-primary">Your Cart is Empty</CardTitle></CardHeader>
            <CardContent>
              <p className="mb-4 text-muted-foreground">You need to add items to your cart before you can checkout.</p>
              <Button asChild><Link href="/shop">Go Shopping</Link></Button>
            </CardContent>
          </Card>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="container py-4 md:py-8 lg:py-12">
        <header className="mb-8 text-center">
          <h1 className="font-headline text-4xl font-bold text-primary">Checkout</h1>
           {!authContextUser && !authLoading && (
             <p className="text-sm text-muted-foreground mt-2">
               Proceeding as Guest. <Link href="/login?redirect=/checkout" className="text-primary hover:underline">Login</Link> or <Link href="/signup?redirect=/checkout" className="text-primary hover:underline">Create an Account</Link>?
             </p>
           )}
        </header>

        <div className="grid lg:grid-cols-3 gap-12 items-start">
          <form onSubmit={handleSubmit(onSubmit)} className="lg:col-span-2 space-y-8">
            <Card className="shadow-lg border-primary/10">
              <CardHeader>
                <CardTitle className="font-headline text-2xl text-primary">Shipping Details</CardTitle>
                <CardDescription>Enter your name and shipping address.</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="customerName">Full Name*</Label>
                  <Input id="customerName" {...register("customerName")} className="bg-background" />
                  {errors.customerName && <p className="text-sm text-destructive">{errors.customerName.message}</p>}
                </div>

                {authContextUser ? (
                  <div className="space-y-2">
                    <Label htmlFor="customerEmailAccount">Account Email (for order confirmation)</Label>
                    <Input
                      id="customerEmailAccount"
                      type="email"
                      value={authContextUser.email || ''}
                      readOnly
                      className="bg-muted border-muted cursor-not-allowed"
                    />
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Info className="h-3 w-3"/> Order confirmation will be sent to this account email.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="customerEmail">Email Address* (for guest checkout)</Label>
                    <Input
                      id="customerEmail"
                      type="email"
                      {...register("customerEmail")}
                      className="bg-background"
                      placeholder="your.email@example.com"
                    />
                    {errors.customerEmail && <p className="text-sm text-destructive">{errors.customerEmail.message}</p>}
                  </div>
                )}

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="customerPhone">Phone Number (for delivery)</Label>
                  <Input id="customerPhone" type="tel" {...register("customerPhone")} className="bg-background" />
                   {errors.customerPhone && <p className="text-sm text-destructive">{errors.customerPhone.message}</p>}
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="shippingAddressStreet">Street Address*</Label>
                  <Input id="shippingAddressStreet" {...register("shippingAddressStreet")} className="bg-background" />
                  {errors.shippingAddressStreet && <p className="text-sm text-destructive">{errors.shippingAddressStreet.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shippingAddressCity">City*</Label>
                  <Input id="shippingAddressCity" {...register("shippingAddressCity")} className="bg-background" />
                  {errors.shippingAddressCity && <p className="text-sm text-destructive">{errors.shippingAddressCity.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shippingAddressPostalCode">Postal Code*</Label>
                  <Input id="shippingAddressPostalCode" {...register("shippingAddressPostalCode")} className="bg-background" />
                  {errors.shippingAddressPostalCode && <p className="text-sm text-destructive">{errors.shippingAddressPostalCode.message}</p>}
                </div>
                 <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="shippingAddressCountry">Country*</Label>
                  <Input id="shippingAddressCountry" {...register("shippingAddressCountry")} className="bg-background" />
                  {errors.shippingAddressCountry && <p className="text-sm text-destructive">{errors.shippingAddressCountry.message}</p>}
                </div>
                 <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="orderNotes">Order Notes (Optional)</Label>
                    <Textarea id="orderNotes" {...register("orderNotes")} placeholder="Any special instructions for your order..." className="bg-background" />
                    {errors.orderNotes && <p className="text-sm text-destructive">{errors.orderNotes.message}</p>}
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-primary/10">
              <CardHeader>
                <CardTitle className="font-headline text-2xl text-primary">Payment Method</CardTitle>
                <CardDescription>Choose how you'd like to pay for your order</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Select Payment Method</Label>
                  <div className="flex gap-4">
                    <Button
                      type="button"
                      variant={paymentMethod === 'card' ? 'default' : 'outline'}
                      onClick={() => setPaymentMethod('card')}
                      className="flex-1"
                      disabled={isSubmitting || paymentProcessing}
                    >
                      Credit/Debit Card
                    </Button>
                    <Button
                      type="button"
                      variant={paymentMethod === 'cod' ? 'default' : 'outline'}
                      onClick={() => setPaymentMethod('cod')}
                      className="flex-1"
                      disabled={isSubmitting || paymentProcessing}
                    >
                      Cash on Delivery
                    </Button>
                  </div>
                </div>
                
                {paymentMethod === 'card' && (
                  <div className="p-4 bg-muted rounded-md space-y-2">
                    <p className="text-sm font-medium">Secure Card Payment</p>
                    <p className="text-xs text-muted-foreground">
                      You will be redirected to JazzCash secure payment page to complete your payment.
                      We accept Visa, Mastercard, PayPak, and other major cards.
                    </p>
                    <div className="flex gap-2 mt-2">
                      <span className="text-xs px-2 py-1 bg-background rounded">Visa</span>
                      <span className="text-xs px-2 py-1 bg-background rounded">Mastercard</span>
                      <span className="text-xs px-2 py-1 bg-background rounded">PayPak</span>
                    </div>
                  </div>
                )}
                
                {paymentMethod === 'cod' && (
                  <div className="p-4 bg-muted rounded-md">
                    <p className="text-sm text-muted-foreground">
                      Pay with cash when your order is delivered. No additional fees.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-lg border-primary/10">
              <CardHeader>
                <CardTitle className="font-headline text-2xl text-primary flex items-center gap-2">
                  <Ticket className="h-5 w-5" />
                  Discount Coupon
                </CardTitle>
                <CardDescription>Have a coupon code? Apply it to get discounts!</CardDescription>
              </CardHeader>
              <CardContent>
                {couponValidation?.isValid ? (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Check className="h-5 w-5 text-green-600" />
                        <div>
                          <p className="font-semibold text-green-800">{couponValidation.coupon?.name}</p>
                          <p className="text-sm text-green-600">Code: {couponValidation.coupon?.code}</p>
                          {couponValidation.discount && (
                            <p className="text-sm text-green-600">
                              You saved PKR {(couponValidation.discount.amount + couponValidation.discount.shippingDiscount).toLocaleString()}
                            </p>
                          )}
                        </div>
                      </div>
                      <Button 
                        type="button"
                        variant="ghost" 
                        size="sm" 
                        onClick={handleRemoveCoupon}
                        className="text-green-700 hover:text-green-800"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        placeholder="Enter coupon code"
                        className="bg-background"
                        disabled={isCouponLoading}
                      />
                      <Button 
                        type="button"
                        onClick={handleCouponValidation}
                        disabled={isCouponLoading || !couponCode.trim()}
                        variant="outline"
                      >
                        {isCouponLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'Apply'
                        )}
                      </Button>
                    </div>
                    {couponValidation && !couponValidation.isValid && (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <div className="flex items-center gap-2">
                          <X className="h-4 w-4 text-red-600" />
                          <p className="text-sm text-red-800">{couponValidation.error}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            <Button type="submit" size="lg" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isSubmitting || paymentProcessing || cartItems.length === 0}>
              {(isSubmitting || paymentProcessing) ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
              {paymentProcessing 
                ? 'Redirecting to Payment...' 
                : isSubmitting 
                  ? 'Placing Order...' 
                  : paymentMethod === 'card'
                    ? `Pay with Card (PKR ${total.toLocaleString()})`
                    : `Place Order (PKR ${total.toLocaleString()})`
              }
            </Button>
          </form>

          <Card className="lg:col-span-1 p-6 shadow-xl border-primary/20 sticky top-24">
            <CardHeader>
              <CardTitle className="font-headline text-2xl text-primary">Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {cartItems.map(item => (
                <div key={item.cartItemId} className="flex items-center justify-between text-sm">
                   <div className="flex items-center gap-2">
                    <Image src={item.image} alt={item.name} width={40} height={40} className="rounded object-cover"/>
                    <div>
                        <p className="font-medium truncate max-w-[150px]">{item.name}</p>
                        <p className="text-xs text-muted-foreground">{item.variantName}</p>
                        <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                    </div>
                   </div>
                  <span>PKR {(item.price * item.quantity).toLocaleString()}</span>
                </div>
              ))}
              <Separator />
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>PKR {subtotal.toLocaleString()}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Coupon Discount ({couponValidation?.coupon?.code})</span>
                  <span>-PKR {couponDiscount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span className={shippingDiscount > 0 ? "line-through text-muted-foreground" : ""}>
                  PKR {baseShippingCost.toLocaleString()}
                </span>
              </div>
              {shippingDiscount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Free Delivery Discount</span>
                  <span>-PKR {shippingDiscount.toLocaleString()}</span>
                </div>
              )}
              {finalShippingCost > 0 && shippingDiscount > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Final Shipping</span>
                  <span>PKR {finalShippingCost.toLocaleString()}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>PKR {total.toLocaleString()}</span>
              </div>
            </CardContent>
            <CardFooter className="mt-4 flex flex-col items-start gap-4">
               <p className="text-xs text-muted-foreground pt-4 border-t w-full">By placing this order, you agree to our Terms & Conditions.</p>
            </CardFooter>
          </Card>
        </div>
      </div>
    </PageWrapper>
  );
}
