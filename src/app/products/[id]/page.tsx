

'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';

import { PageWrapper } from "@/components/layout/PageWrapper";
import { ProductCard } from "@/components/shared/ProductCard";
import { ProductImageSlider } from '@/components/shared/ProductImageSlider';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from '@/components/ui/label';
import { Separator } from "@/components/ui/separator";
import {
  SimpleAccordion,
  SimpleAccordionContent,
  SimpleAccordionItem,
  SimpleAccordionTrigger,
} from "@/components/ui/simple-accordion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Star, ShoppingBag, Minus, Plus, Heart, Info, ArrowLeft, ThumbsUp, Package, Truck, MessageSquare } from "lucide-react";
import type { Product, ProductVariant, Category, Review, SiteSettings, ReviewInput } from '@/types';
import { getProductById, getProducts } from '@/services/productService';
import { getCategoryById } from '@/services/categoryService';
import { getSiteSettings } from '@/services/homepageConfigService';
import { getReviewsByProductId, hasUserPurchasedProduct, addReview } from '@/services/reviewService';
import { useCartWishlist } from '@/hooks/use-cart-wishlist';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import { ReviewList } from '@/components/reviews/ReviewList';
import { ReviewForm } from '@/components/reviews/ReviewForm';
import { cn } from '@/lib/utils';

export default function ProductDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const { toast } = useToast();
  const { currentUser, loading: authLoading } = useAuth();
  const { addToCart, addToWishlist, removeFromWishlist, isProductInWishlist } = useCartWishlist();

  const [product, setProduct] = useState<Product | null>(null);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [productCategory, setProductCategory] = useState<Category | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [canUserReview, setCanUserReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedColor, setSelectedColor] = useState<string | undefined>(undefined);
  const [selectedSize, setSelectedSize] = useState<string | undefined>(undefined);
  const [quantity, setQuantity] = useState<number>(1);

  const availableColors = product?.availableColors || [];
  const availableSizes = product?.availableSizes || [];

  const currentVariant = product?.variants.find(
    v => v.color === (selectedColor || "N/A") && v.size === (selectedSize || "N/A")
  );
  const totalStock = currentVariant?.stock ?? 0;

  const fetchProductData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [fetchedProduct, settings] = await Promise.all([getProductById(id), getSiteSettings()]);
      setSiteSettings(settings);
      
      if (fetchedProduct) {
        setProduct(fetchedProduct);

        if (fetchedProduct.availableColors?.length > 0) setSelectedColor(fetchedProduct.availableColors[0]);
        if (fetchedProduct.availableSizes?.length > 0) setSelectedSize(fetchedProduct.availableSizes[0]);
        if (fetchedProduct.availableColors?.length && !fetchedProduct.availableSizes?.length) setSelectedSize("N/A");
        if (!fetchedProduct.availableColors?.length && fetchedProduct.availableSizes?.length) setSelectedColor("N/A");
        if (!fetchedProduct.availableColors?.length && !fetchedProduct.availableSizes?.length) {
            setSelectedColor("N/A"); setSelectedSize("N/A");
        }

        const [category, relProducts, fetchedReviews] = await Promise.all([
          fetchedProduct.categoryId ? getCategoryById(fetchedProduct.categoryId) : Promise.resolve(null),
          fetchedProduct.categoryId ? getProducts(1, 4, { categoryIds: [fetchedProduct.categoryId] }, true) : Promise.resolve({ products: [] }),
          getReviewsByProductId(id)
        ]);

        setProductCategory(category);
        setRelatedProducts(relProducts.products.filter(p => p.id !== fetchedProduct.id));
        setReviews(fetchedReviews);

      } else {
        setError("Product not found or is not available.");
        setProduct(null);
      }
    } catch (err) {
      console.error("Error fetching product details:", err);
      setError((err as Error).message || "Failed to load product data.");
      setProduct(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProductData();
  }, [fetchProductData]);

  useEffect(() => {
    const checkReviewEligibility = async () => {
        if(currentUser && product) {
            const hasPurchased = await hasUserPurchasedProduct(currentUser.id, product.id);
            setCanUserReview(hasPurchased);
        } else {
            setCanUserReview(false);
        }
    };
    if (!loading && !authLoading) {
        checkReviewEligibility();
    }
  }, [currentUser, product, loading, authLoading]);

  const handleQuantityChange = (change: number) => {
    const newQuantity = quantity + change;
    if (newQuantity >= 1 && newQuantity <= totalStock) {
      setQuantity(newQuantity);
    } else if (newQuantity > totalStock && totalStock > 0) {
      setQuantity(totalStock);
      toast({ title: "Stock Limit", description: `Maximum ${totalStock} items available for this variant.`, variant: "default" });
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    if (!isNaN(val)) {
      if (val >= 1 && val <= totalStock) {
        setQuantity(val);
      } else if (val > totalStock && totalStock > 0) {
        setQuantity(totalStock);
      } else if (val < 1) {
        setQuantity(1);
      }
    } else if (e.target.value === '') {
       setQuantity(1);
    }
  };

  const handleAddToCart = () => {
    if (product && totalStock > 0 && quantity > 0 && currentVariant) {
      addToCart(product, currentVariant, quantity);
    } else if (totalStock === 0) {
        toast({ title: "Out of Stock", description: "This variant is currently out of stock.", variant: "destructive"});
    }
  };
  
  const handleWishlistToggle = () => {
    if (product) {
      if (isProductInWishlist(product.id)) {
        removeFromWishlist(product.id);
      } else {
        addToWishlist(product);
      }
    }
  };

  const handleReviewSubmit = async (rating: number, text: string) => {
    if (!currentUser || !product) {
      toast({ title: "Error", description: "You must be logged in to leave a review.", variant: "destructive" });
      return;
    }
    try {
      const reviewData: ReviewInput = {
        userId: currentUser.id,
        productId: product.id,
        displayName: currentUser.displayName || 'Anonymous',
        rating,
        text
      };
      await addReview(reviewData);
      toast({ title: "Review Submitted", description: "Thank you for your feedback!" });
      fetchProductData(); // Refresh reviews
    } catch(e) {
      toast({ title: "Error Submitting Review", description: (e as Error).message, variant: "destructive" });
    }
  };

  if (loading) {
    return (
      <PageWrapper>
        <div className="container py-6 md:py-12">
          <div className="grid md:grid-cols-2 gap-12">
            <div>
              <Skeleton className="w-full aspect-square rounded-lg" />
              <div className="flex gap-2 mt-4">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="w-24 h-24 rounded" />)}
              </div>
            </div>
            <div className="space-y-6">
              <Skeleton className="h-10 w-3/4" />
              <Skeleton className="h-8 w-1/4" />
              <Skeleton className="h-5 w-1/2" />
              <div className="space-y-3">
                <Skeleton className="h-6 w-1/3" />
                <div className="flex gap-2"><Skeleton className="h-10 w-16 rounded-md" /><Skeleton className="h-10 w-16 rounded-md" /></div>
              </div>
              <div className="space-y-3">
                <Skeleton className="h-6 w-1/3" />
                <div className="flex gap-2"><Skeleton className="h-10 w-16 rounded-md" /><Skeleton className="h-10 w-16 rounded-md" /></div>
              </div>
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-10 w-1/3" />
            </div>
          </div>
        </div>
      </PageWrapper>
    );
  }

  if (error) {
    return (
      <PageWrapper>
        <div className="container py-6 md:py-12 text-center">
          <Alert variant="destructive" className="max-w-md mx-auto">
            <Info className="h-4 w-4" />
            <AlertTitle>Error Loading Product</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button asChild className="mt-6">
            <Link href="/shop"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Shop</Link>
          </Button>
        </div>
      </PageWrapper>
    );
  }

  if (!product) {
    return (
      <PageWrapper>
        <div className="container py-6 md:py-12 text-center">
          <Alert className="max-w-md mx-auto">
            <Info className="h-4 w-4" />
            <AlertTitle>Product Not Found</AlertTitle>
            <AlertDescription>The product you are looking for could not be found.</AlertDescription>
          </Alert>
           <Button asChild className="mt-6">
            <Link href="/shop"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Shop</Link>
          </Button>
        </div>
      </PageWrapper>
    );
  }

  const isInWishlist = isProductInWishlist(product.id);
  const isDiscounted = product.originalPrice != null && product.originalPrice > product.price;
  const galleryImages = [product.image, ...(product.images || [])].filter(Boolean) as string[];
  const isTitanTheme = siteSettings?.activeTheme === 'titan';

  return (
    <PageWrapper>
      <div className="container py-4 md:py-8 lg:py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-start">
          {/* Image Gallery */}
          <div className="relative md:sticky md:top-24">
            <ProductImageSlider images={galleryImages} productName={product.name} />
          </div>

          {/* Product Details */}
          <div className="space-y-6">
            <nav className="text-sm text-muted-foreground">
              <Link href="/shop" className="hover:text-primary">Shop</Link>
              {productCategory && (
                <>
                  {' / '}
                  <Link href={`/categories/${productCategory.id}`} className="hover:text-primary">{productCategory.name}</Link>
                </>
              )}
              {' / '}
              <span className="text-foreground">{product.name}</span>
            </nav>

            <h1 className="font-headline text-3xl lg:text-4xl font-bold text-primary">{product.name}</h1>
            
            <div className="flex items-baseline space-x-3">
              <p className="text-antique-gold font-semibold text-3xl">PKR {product.price.toLocaleString()}</p>
              {isDiscounted && (
                <span className="text-xl text-muted-foreground line-through">PKR {product.originalPrice?.toLocaleString()}</span>
              )}
            </div>

            {product.rating && (
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={`w-5 h-5 ${i < Math.floor(product.rating as number) ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`} />
                ))}
                <span className="ml-2 text-sm text-muted-foreground">({product.rating})</span>
              </div>
            )}

            {isTitanTheme ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {availableColors.length > 0 && (
                    <div className="space-y-2">
                        <Label htmlFor="color-select">Color</Label>
                        <Select value={selectedColor} onValueChange={setSelectedColor}>
                            <SelectTrigger id="color-select"><SelectValue placeholder="Select a color" /></SelectTrigger>
                            <SelectContent>
                                {availableColors.map(color => (
                                    <SelectItem key={color} value={color}>{color}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                  )}
                  {availableSizes.length > 0 && (
                     <div className="space-y-2">
                        <Label htmlFor="size-select">Size</Label>
                        <Select value={selectedSize} onValueChange={setSelectedSize}>
                            <SelectTrigger id="size-select"><SelectValue placeholder="Select a size" /></SelectTrigger>
                            <SelectContent>
                                {availableSizes.map(size => (
                                    <SelectItem key={size} value={size}>{size}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                  )}
                </div>
            ) : (
              <>
                {/* Color Options */}
                {availableColors.length > 0 && (
                  <div className="space-y-2">
                    <Label className="text-base">Color: <span className="font-semibold">{selectedColor === "N/A" ? "Default" : selectedColor}</span></Label>
                    <div className="flex flex-wrap gap-2">
                      {availableColors.map(color => (
                        <Button
                          key={color}
                          variant={selectedColor === color ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedColor(color)}
                          className={`px-4 py-2 rounded-md ${selectedColor === color ? 'ring-2 ring-offset-2 ring-primary' : ''}`}
                        >
                          {color}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Size Options */}
                {availableSizes.length > 0 && (
                   <div className="space-y-2">
                    <Label className="text-base">Size: <span className="font-semibold">{selectedSize === "N/A" ? "Standard" : selectedSize}</span></Label>
                    <div className="flex flex-wrap gap-2">
                      {availableSizes.map(size => (
                        <Button
                          key={size}
                          variant={selectedSize === size ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedSize(size)}
                          className={`px-4 py-2 rounded-md ${selectedSize === size ? 'ring-2 ring-offset-2 ring-primary' : ''}`}
                        >
                          {size}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
            
            {/* Stock Info */}
            <p className={`text-sm ${totalStock > 0 && totalStock <= 5 ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}>
              {totalStock > 0 ? `${totalStock} items in stock` : 'Out of stock for this variant'}
            </p>

            {/* Quantity & Add to Cart */}
            <div className="flex items-center flex-wrap gap-4">
              <div className="flex items-center border border-border rounded-md">
                <Button variant="ghost" size="icon" onClick={() => handleQuantityChange(-1)} disabled={quantity <= 1 || totalStock === 0}>
                  <Minus className="h-4 w-4" />
                </Button>
                <Input
                    type="number"
                    value={quantity}
                    onChange={handleInputChange}
                    onBlur={(e) => { if (parseInt(e.target.value, 10) < 1 || isNaN(parseInt(e.target.value, 10))) setQuantity(1);}} // Ensure quantity is at least 1
                    className="w-16 h-10 text-center border-0 focus-visible:ring-0 bg-transparent"
                    min="1"
                    max={Math.max(1, totalStock)} // Ensure max is at least 1 if totalStock is 0 to prevent invalid input
                    disabled={totalStock === 0}
                />
                <Button variant="ghost" size="icon" onClick={() => handleQuantityChange(1)} disabled={quantity >= totalStock || totalStock === 0}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex items-center gap-2 flex-grow min-w-[200px]">
                <Button size="lg" className="flex-1 bg-primary hover:bg-primary/90" onClick={handleAddToCart} disabled={totalStock === 0 || quantity === 0}>
                    <ShoppingBag className="mr-2 h-5 w-5" /> Add to Cart
                </Button>
                <Button variant="outline" size="icon" aria-label="Toggle Wishlist" onClick={handleWishlistToggle}>
                    <Heart className={`h-5 w-5 ${isInWishlist ? 'fill-red-500 text-red-500' : ''}`} />
                </Button>
              </div>
            </div>

            <SimpleAccordion type="single" defaultValue="description" className="w-full">
              {product.description && (
                <SimpleAccordionItem value="description">
                  <SimpleAccordionTrigger className="text-lg font-semibold hover:text-primary">Product Description</SimpleAccordionTrigger>
                  <SimpleAccordionContent className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-line">
                    {product.description}
                  </SimpleAccordionContent>
                </SimpleAccordionItem>
              )}
              {product.materials && product.materials.length > 0 && (
                <SimpleAccordionItem value="materials">
                  <SimpleAccordionTrigger className="text-lg font-semibold hover:text-primary">Materials & Care</SimpleAccordionTrigger>
                  <SimpleAccordionContent className="prose prose-sm max-w-none text-muted-foreground">
                    <ul className="list-disc pl-5 space-y-1">
                      {product.materials.map((material, i) => <li key={i}>{material}</li>)}
                    </ul>
                  </SimpleAccordionContent>
                </SimpleAccordionItem>
              )}
              <SimpleAccordionItem value="shipping">
                <SimpleAccordionTrigger className="text-lg font-semibold hover:text-primary">Shipping & Returns</SimpleAccordionTrigger>
                <SimpleAccordionContent className="prose prose-sm max-w-none text-muted-foreground space-y-2">
                  <p><Truck className="inline-block mr-2 h-5 w-5 text-primary" />Standard shipping: 5-7 business days.</p>
                  <p><ThumbsUp className="inline-block mr-2 h-5 w-5 text-green-600" />Easy 14-day returns. See our <Link href="/returns-policy" className="text-primary hover:underline">Return Policy</Link> for details.</p>
                </SimpleAccordionContent>
              </SimpleAccordionItem>
            </SimpleAccordion>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <section id="reviews" className="mt-16 pt-12 border-t border-border">
          <h2 className="font-headline text-3xl font-semibold text-center mb-8 text-primary">Customer Reviews</h2>
          <div className="grid md:grid-cols-2 gap-12 items-start">
            <div>
              {currentUser ? (
                canUserReview ? (
                   <ReviewForm onSubmit={handleReviewSubmit} />
                ) : (
                  <Alert>
                    <MessageSquare className="h-4 w-4"/>
                    <AlertTitle>Leave a Review</AlertTitle>
                    <AlertDescription>You must purchase this product before you can leave a review.</AlertDescription>
                  </Alert>
                )
              ) : (
                 <Alert>
                    <MessageSquare className="h-4 w-4"/>
                    <AlertTitle>Login to Review</AlertTitle>
                    <AlertDescription>
                        Please <Link href={`/login?redirect=/products/${id}`} className="font-bold hover:underline">login</Link> to leave a review.
                    </AlertDescription>
                  </Alert>
              )}
            </div>
            <ReviewList reviews={reviews} />
          </div>
        </section>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-border">
            <h2 className="font-headline text-3xl font-semibold text-center mb-8 text-primary">You Might Also Like</h2>
            <div className="grid grid-cols-1 xxs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4 lg:gap-6">
              {relatedProducts.map(relatedProduct => (
                 <div key={relatedProduct.id} className="w-full max-w-xs justify-self-center xl:justify-self-center">
                    <ProductCard product={relatedProduct} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </PageWrapper>
  );
}
