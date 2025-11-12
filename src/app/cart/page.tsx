'use client';

import { PageWrapper } from "@/components/layout/PageWrapper";
import { useCartWishlist } from "@/hooks/use-cart-wishlist";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTheme } from '@/components/theme/ThemeProvider';
import { GlassCard } from '@/components/ui/glass-card';
import { GlassButton } from '@/components/ui/glass-button';
import { GlassInput } from '@/components/ui/glass-input';

export default function CartPage() {
  const { cartItems, removeFromCart, updateCartItemQuantity, getCartTotal, clearCart } = useCartWishlist();
  const { theme } = useTheme();

  const handleQuantityChange = (cartItemId: string, currentQuantity: number, change: number, stock: number) => {
    const newQuantity = currentQuantity + change;
    if (newQuantity < 1) {
      removeFromCart(cartItemId);
    } else if (newQuantity > stock) {
        // Do not update if trying to go above stock
        // The context/hook will show a toast.
    } else {
      updateCartItemQuantity(cartItemId, newQuantity);
    }
  };
  
  const handleInputChange = (cartItemId: string, value: string) => {
      if (value === '') return; // Let onBlur handle empty input
      const newQuantity = parseInt(value, 10);
      if (!isNaN(newQuantity)) {
          updateCartItemQuantity(cartItemId, newQuantity);
      }
  };

  const handleInputBlur = (cartItemId: string, value: string) => {
      if (value === '') {
          updateCartItemQuantity(cartItemId, 1);
      }
  };

  const subtotal = getCartTotal();
  const shippingCost = subtotal > 0 ? 250 : 0;
  const total = subtotal + shippingCost;

  // Determine which components to use based on theme
  const CardComponent = theme === 'glass' ? GlassCard : Card;
  const ButtonComponent = theme === 'glass' ? GlassButton : Button;
  const InputComponent = theme === 'glass' ? GlassInput : Input;

  return (
    <PageWrapper>
      <div className="container py-4 md:py-8 lg:py-12">
        <header className="mb-8 text-center">
          <h1 className="font-headline text-4xl font-bold text-primary">Your Shopping Cart</h1>
        </header>

        {cartItems.length === 0 ? (
          <CardComponent className="text-center py-12 shadow-lg border-primary/10">
            <CardHeader>
                <ShoppingBag className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
              <CardTitle className="font-headline text-2xl">Your Cart is Empty</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="mb-6">
                Looks like you haven&apos;t added any items to your cart yet.
              </CardDescription>
              <ButtonComponent asChild size="lg">
                <Link href="/shop">Start Shopping</Link>
              </ButtonComponent>
            </CardContent>
          </CardComponent>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8 items-start">
            <div className="lg:col-span-2 space-y-6">
              {cartItems.map(item => (
                <CardComponent key={item.cartItemId} className="flex flex-col sm:flex-row items-center gap-4 p-4 shadow-md border-primary/10 max-[350px]:flex-col max-[350px]:items-start">
                  <Image
                    src={item.image}
                    alt={item.name}
                    width={120}
                    height={120}
                    className="rounded-md object-cover aspect-square max-[350px]:w-full max-[350px]:max-w-[120px]"
                  />
                  <div className="flex-grow max-[350px]:w-full">
                    <h3 className="font-headline text-lg text-primary hover:underline">
                      <Link href={`/products/${item.productId}`}>{item.name}</Link>
                    </h3>
                    {item.variantName && <p className="text-sm font-medium text-muted-foreground">{item.variantName}</p>}
                    <p className="text-sm text-muted-foreground">Price: PKR {item.price.toLocaleString()}</p>
                    <p className="text-sm text-muted-foreground">Stock Available: {item.stock}</p>
                  </div>
                  <div className="flex items-center gap-2 max-[350px]:w-full max-[350px]:justify-between">
                    <div className="flex items-center gap-2">
                      <ButtonComponent variant="outline" size="icon" onClick={() => handleQuantityChange(item.cartItemId, item.quantity, -1, item.stock)}>
                        <Minus className="h-4 w-4" />
                      </ButtonComponent>
                      <InputComponent
                          type="number"
                          value={item.quantity}
                          onChange={(e) => handleInputChange(item.cartItemId, e.target.value)}
                          onBlur={(e) => handleInputBlur(item.cartItemId, e.target.value)}
                          className="w-16 h-9 text-center bg-background max-[350px]:w-12"
                          min="1"
                          max={item.stock}
                      />
                      <ButtonComponent variant="outline" size="icon" onClick={() => handleQuantityChange(item.cartItemId, item.quantity, 1, item.stock)} disabled={item.quantity >= item.stock}>
                        <Plus className="h-4 w-4" />
                      </ButtonComponent>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold w-24 text-right max-[350px]:w-auto max-[350px]:text-left">PKR {(item.price * item.quantity).toLocaleString()}</p>
                      <ButtonComponent variant="ghost" size="icon" onClick={() => removeFromCart(item.cartItemId)} className="text-destructive hover:text-destructive/80">
                        <Trash2 className="h-5 w-5" />
                      </ButtonComponent>
                    </div>
                  </div>
                </CardComponent>
              ))}
              <div className="flex justify-end mt-6">
                <ButtonComponent variant="outline" onClick={clearCart} className="text-destructive border-destructive hover:bg-destructive/10">
                  Clear Cart
                </ButtonComponent>
              </div>
            </div>

            <CardComponent className="lg:col-span-1 p-6 shadow-xl border-primary/20 sticky top-24 max-[350px]:w-full">
              <CardHeader>
                <CardTitle className="font-headline text-2xl text-primary">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>PKR {subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>PKR {shippingCost.toLocaleString()}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>PKR {total.toLocaleString()}</span>
                </div>
              </CardContent>
              <CardFooter className="mt-4">
                <ButtonComponent 
                  asChild 
                  size="lg" 
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                  disabled={cartItems.length === 0}
                >
                  <Link href="/checkout">
                    Proceed to Checkout <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </ButtonComponent>
              </CardFooter>
            </CardComponent>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}