import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { withSuperAdmin } from '@/lib/auth-middleware';
import { requireCSRF } from '@/lib/csrf';
import { addSecurityHeaders } from '@/lib/security-headers';
import { toSnakeCase } from '@/lib/supabase-data-service';

/**
 * Populate Supabase with sample data for BJ Clothing
 * POST /api/data/populate
 */
export async function POST(request: NextRequest) {
  // CSRF protection
  const csrfCheck = requireCSRF(request);
  if (!csrfCheck.valid) {
    return addSecurityHeaders(NextResponse.json(
      { success: false, error: csrfCheck.error || 'CSRF validation failed' },
      { status: 403 }
    ));
  }

  // Only super admin can populate data
  const handler = withSuperAdmin(async (req, user) => {
    try {
      const supabase = getSupabaseAdmin();
      const results: Record<string, any> = {};

      // 1. Populate Categories
      console.log('[POPULATE] Creating categories...');
      const categories = [
        { name: "Men's Clothing", slug: "mens-clothing", description: "Stylish and comfortable clothing for men.", order_index: 1 },
        { name: "Women's Clothing", slug: "womens-clothing", description: "Trendy and elegant clothing for women.", order_index: 2 },
        { name: "T-Shirts", slug: "t-shirts", description: "Comfortable and stylish t-shirts for everyday wear.", order_index: 3 },
        { name: "Dresses", slug: "dresses", description: "Beautiful dresses for every occasion.", order_index: 4 },
        { name: "Pants & Jeans", slug: "pants-jeans", description: "Comfortable pants and jeans for all occasions.", order_index: 5 },
        { name: "Shirts", slug: "shirts", description: "Formal and casual shirts for any occasion.", order_index: 6 },
        { name: "Accessories", slug: "accessories", description: "Complete your look with our accessories.", order_index: 7 },
      ];

      const { data: categoryData, error: categoryError } = await supabase
        .from('categories')
        .upsert(categories, { onConflict: 'slug' })
        .select();

      if (categoryError) throw new Error(`Categories: ${categoryError.message}`);
      results.categories = categoryData?.length || 0;

      // 2. Populate Collections
      console.log('[POPULATE] Creating collections...');
      const collections = [
        { name: "Premium Fashion", slug: "premium-fashion", description: "Discover our exclusive collection of high-quality fashion pieces.", order_index: 1 },
        { name: "Summer Collection", slug: "summer-collection", description: "Stay cool and stylish with our summer essentials.", order_index: 2 },
        { name: "Casual Wear", slug: "casual-wear", description: "Comfortable and stylish everyday clothing.", order_index: 3 },
        { name: "Office Essentials", slug: "office-essentials", description: "Professional attire for the modern workplace.", order_index: 4 },
      ];

      const { data: collectionData, error: collectionError } = await supabase
        .from('collections')
        .upsert(collections, { onConflict: 'slug' })
        .select();

      if (collectionError) throw new Error(`Collections: ${collectionError.message}`);
      results.collections = collectionData?.length || 0;

      // 3. Populate Drops
      console.log('[POPULATE] Creating drops...');
      const drops = [
        { name: "Spring Collection 2024", slug: "spring-collection-2024", description: "Fresh and vibrant clothing to welcome the spring season.", is_active: true },
        { name: "New Arrivals", slug: "new-arrivals", description: "Latest fashion trends and newest additions to our collection.", is_active: true },
        { name: "Summer Sale", slug: "summer-sale", description: "Special discounts on summer favorites.", is_active: true },
      ];

      const { data: dropData, error: dropError } = await supabase
        .from('drops')
        .upsert(drops, { onConflict: 'slug' })
        .select();

      if (dropError) throw new Error(`Drops: ${dropError.message}`);
      results.drops = dropData?.length || 0;

      // Get category/collection/drop IDs for products
      const categoryMap: Record<string, string> = {};
      categoryData?.forEach((cat: any) => {
        categoryMap[cat.slug] = cat.id;
      });

      const collectionMap: Record<string, string> = {};
      collectionData?.forEach((col: any) => {
        collectionMap[col.slug] = col.id;
      });

      const dropMap: Record<string, string> = {};
      dropData?.forEach((drop: any) => {
        dropMap[drop.slug] = drop.id;
      });

      // 4. Populate Products
      console.log('[POPULATE] Creating products...');
      const products = [
        {
          name: "Classic White T-Shirt",
          name_lowercase: "classic white t-shirt",
          name_keywords: ["classic", "white", "t-shirt", "tshirt", "tee"],
          price: 25.00,
          original_price: null,
          image: "/media/placeholder-product.jpg",
          images: ["/media/placeholder-product.jpg"],
          category_id: categoryMap["t-shirts"],
          collection_id: collectionMap["casual-wear"],
          drop_id: dropMap["new-arrivals"],
          rating: 4.8,
          materials: ["100% Cotton", "Premium Quality"],
          occasion: "Casual",
          description: "Essential white t-shirt made from premium cotton. Perfect for everyday wear, this classic piece is comfortable, durable, and versatile.",
          available_colors: ["White", "Black", "Navy", "Grey"],
          available_sizes: ["S", "M", "L", "XL", "XXL"],
          variants: [
            { color: "White", size: "S", stock: 15 },
            { color: "White", size: "M", stock: 25 },
            { color: "White", size: "L", stock: 20 },
            { color: "Black", size: "M", stock: 18 },
            { color: "Black", size: "L", stock: 22 },
            { color: "Navy", size: "M", stock: 12 },
            { color: "Navy", size: "L", stock: 15 },
          ],
          status: "published",
        },
        {
          name: "Elegant Summer Dress",
          name_lowercase: "elegant summer dress",
          name_keywords: ["elegant", "summer", "dress", "casual", "fashion"],
          price: 79.99,
          original_price: 99.99,
          image: "/media/placeholder-product.jpg",
          images: ["/media/placeholder-product.jpg"],
          category_id: categoryMap["dresses"],
          collection_id: collectionMap["summer-collection"],
          drop_id: dropMap["spring-collection-2024"],
          rating: 4.9,
          materials: ["Polyester", "Spandex", "Breathable Fabric"],
          occasion: "Casual, Party",
          description: "Beautiful flowing summer dress perfect for warm weather. Features a flattering A-line silhouette and comfortable fit.",
          available_colors: ["Floral Print", "Sky Blue", "Coral"],
          available_sizes: ["XS", "S", "M", "L"],
          variants: [
            { color: "Floral Print", size: "S", stock: 8 },
            { color: "Floral Print", size: "M", stock: 12 },
            { color: "Sky Blue", size: "S", stock: 6 },
            { color: "Sky Blue", size: "M", stock: 10 },
            { color: "Coral", size: "M", stock: 7 },
          ],
          status: "published",
        },
        {
          name: "Premium Denim Jeans",
          name_lowercase: "premium denim jeans",
          name_keywords: ["premium", "denim", "jeans", "pants", "casual"],
          price: 89.99,
          original_price: null,
          image: "/media/placeholder-product.jpg",
          images: ["/media/placeholder-product.jpg"],
          category_id: categoryMap["pants-jeans"],
          collection_id: collectionMap["premium-fashion"],
          drop_id: dropMap["new-arrivals"],
          rating: 4.7,
          materials: ["98% Cotton", "2% Elastane", "Premium Denim"],
          occasion: "Casual",
          description: "Classic fit denim jeans with premium quality fabric. Comfortable stretch material ensures a perfect fit for all-day wear.",
          available_colors: ["Dark Blue", "Light Blue", "Black"],
          available_sizes: ["28", "30", "32", "34", "36"],
          variants: [
            { color: "Dark Blue", size: "30", stock: 10 },
            { color: "Dark Blue", size: "32", stock: 15 },
            { color: "Dark Blue", size: "34", stock: 12 },
            { color: "Light Blue", size: "30", stock: 8 },
            { color: "Light Blue", size: "32", stock: 10 },
            { color: "Black", size: "32", stock: 9 },
          ],
          status: "published",
        },
        {
          name: "Formal Business Shirt",
          name_lowercase: "formal business shirt",
          name_keywords: ["formal", "business", "shirt", "office", "professional"],
          price: 59.99,
          original_price: 79.99,
          image: "/media/placeholder-product.jpg",
          images: ["/media/placeholder-product.jpg"],
          category_id: categoryMap["shirts"],
          collection_id: collectionMap["office-essentials"],
          drop_id: null,
          rating: 4.6,
          materials: ["100% Cotton", "Wrinkle-Free"],
          occasion: "Business, Formal",
          description: "Professional business shirt with wrinkle-free technology. Perfect for the office or formal events. Classic fit with modern details.",
          available_colors: ["White", "Light Blue", "Navy"],
          available_sizes: ["S", "M", "L", "XL"],
          variants: [
            { color: "White", size: "M", stock: 14 },
            { color: "White", size: "L", stock: 18 },
            { color: "Light Blue", size: "M", stock: 12 },
            { color: "Light Blue", size: "L", stock: 15 },
            { color: "Navy", size: "M", stock: 10 },
          ],
          status: "published",
        },
        {
          name: "Casual Hoodie",
          name_lowercase: "casual hoodie",
          name_keywords: ["casual", "hoodie", "sweatshirt", "comfortable", "warm"],
          price: 49.99,
          original_price: null,
          image: "/media/placeholder-product.jpg",
          images: ["/media/placeholder-product.jpg"],
          category_id: categoryMap["mens-clothing"],
          collection_id: collectionMap["casual-wear"],
          drop_id: dropMap["new-arrivals"],
          rating: 4.8,
          materials: ["80% Cotton", "20% Polyester", "Fleece Lining"],
          occasion: "Casual",
          description: "Comfortable and cozy hoodie perfect for cool weather. Features a kangaroo pocket and adjustable drawstring hood.",
          available_colors: ["Grey", "Black", "Navy"],
          available_sizes: ["S", "M", "L", "XL", "XXL"],
          variants: [
            { color: "Grey", size: "M", stock: 20 },
            { color: "Grey", size: "L", stock: 18 },
            { color: "Black", size: "M", stock: 15 },
            { color: "Black", size: "L", stock: 22 },
            { color: "Navy", size: "L", stock: 12 },
          ],
          status: "published",
        },
        {
          name: "Floral Maxi Dress",
          name_lowercase: "floral maxi dress",
          name_keywords: ["floral", "maxi", "dress", "long", "elegant"],
          price: 89.99,
          original_price: 119.99,
          image: "/media/placeholder-product.jpg",
          images: ["/media/placeholder-product.jpg"],
          category_id: categoryMap["dresses"],
          collection_id: collectionMap["premium-fashion"],
          drop_id: dropMap["spring-collection-2024"],
          rating: 4.9,
          materials: ["Viscose", "Elastane", "Breathable"],
          occasion: "Party, Wedding, Formal",
          description: "Stunning floral maxi dress with elegant flow. Perfect for special occasions, weddings, or parties. Features a comfortable fit and beautiful print.",
          available_colors: ["Rose Floral", "Blue Floral", "Purple Floral"],
          available_sizes: ["XS", "S", "M", "L"],
          variants: [
            { color: "Rose Floral", size: "S", stock: 5 },
            { color: "Rose Floral", size: "M", stock: 8 },
            { color: "Blue Floral", size: "S", stock: 6 },
            { color: "Blue Floral", size: "M", stock: 10 },
            { color: "Purple Floral", size: "M", stock: 7 },
          ],
          status: "published",
        },
        {
          name: "Athletic Shorts",
          name_lowercase: "athletic shorts",
          name_keywords: ["athletic", "shorts", "sport", "gym", "active"],
          price: 34.99,
          original_price: null,
          image: "/media/placeholder-product.jpg",
          images: ["/media/placeholder-product.jpg"],
          category_id: categoryMap["pants-jeans"],
          collection_id: collectionMap["casual-wear"],
          drop_id: dropMap["summer-sale"],
          rating: 4.5,
          materials: ["Polyester", "Spandex", "Moisture-Wicking"],
          occasion: "Sport, Casual",
          description: "Comfortable athletic shorts perfect for workouts or casual wear. Features moisture-wicking technology and flexible fit.",
          available_colors: ["Black", "Navy", "Grey"],
          available_sizes: ["S", "M", "L", "XL"],
          variants: [
            { color: "Black", size: "M", stock: 25 },
            { color: "Black", size: "L", stock: 20 },
            { color: "Navy", size: "M", stock: 18 },
            { color: "Grey", size: "L", stock: 15 },
          ],
          status: "published",
        },
        {
          name: "Silk Blouse",
          name_lowercase: "silk blouse",
          name_keywords: ["silk", "blouse", "shirt", "elegant", "formal"],
          price: 69.99,
          original_price: 89.99,
          image: "/media/placeholder-product.jpg",
          images: ["/media/placeholder-product.jpg"],
          category_id: categoryMap["womens-clothing"],
          collection_id: collectionMap["office-essentials"],
          drop_id: null,
          rating: 4.7,
          materials: ["100% Silk", "Luxury Fabric"],
          occasion: "Business, Formal, Party",
          description: "Elegant silk blouse with a sophisticated look. Perfect for the office or special occasions. Features a classic button-up design.",
          available_colors: ["Cream", "Blush", "Navy"],
          available_sizes: ["XS", "S", "M", "L"],
          variants: [
            { color: "Cream", size: "S", stock: 8 },
            { color: "Cream", size: "M", stock: 12 },
            { color: "Blush", size: "S", stock: 6 },
            { color: "Blush", size: "M", stock: 10 },
            { color: "Navy", size: "M", stock: 9 },
          ],
          status: "published",
        },
      ];

      // Convert products to snake_case and insert
      const productsSnakeCase = products.map((product: any) => {
        const converted = toSnakeCase(product);
        // Ensure variants is JSONB (Supabase expects JSON, not stringified)
        // The toSnakeCase should handle arrays, but we need to ensure it's properly formatted
        if (converted.variants && Array.isArray(converted.variants)) {
          // Keep as array - Supabase will handle JSONB conversion
          converted.variants = converted.variants;
        }
        return converted;
      });

      // Insert products - use insert instead of upsert since we're creating new products
      // If products already exist, we'll insert them anyway (they'll get new UUIDs)
      const { data: productData, error: productError } = await supabase
        .from('products')
        .insert(productsSnakeCase)
        .select();

      if (productError) throw new Error(`Products: ${productError.message}`);
      results.products = productData?.length || 0;

      // 5. Populate FAQs
      console.log('[POPULATE] Creating FAQs...');
      const faqs = [
        {
          question: "What is your return policy?",
          answer: "We offer a 30-day return policy on all items. Items must be unworn, unwashed, and in original packaging with tags attached.",
          order_index: 1,
        },
        {
          question: "How long does shipping take?",
          answer: "Standard shipping takes 5-7 business days. Express shipping (2-3 business days) and overnight shipping (1 business day) are also available.",
          order_index: 2,
        },
        {
          question: "Do you offer international shipping?",
          answer: "Yes, we ship internationally to over 50 countries. Shipping costs and delivery times vary by location.",
          order_index: 3,
        },
        {
          question: "What payment methods do you accept?",
          answer: "We accept all major credit cards, PayPal, Apple Pay, and Google Pay.",
          order_index: 4,
        },
        {
          question: "How do I track my order?",
          answer: "Once your order ships, you'll receive a tracking number via email. You can also track your order in your account dashboard.",
          order_index: 5,
        },
        {
          question: "What sizes do you carry?",
          answer: "We carry sizes XS through XXL for most items. Specific size availability is shown on each product page.",
          order_index: 6,
        },
      ];

      // FAQs don't have a unique constraint, so we'll just insert
      // First check if FAQs already exist to avoid duplicates
      const { data: existingFaqs } = await supabase
        .from('faqs')
        .select('question');
      
      const existingQuestions = new Set(existingFaqs?.map(f => f.question) || []);
      const newFaqs = faqs.filter(faq => !existingQuestions.has(faq.question));
      
      let faqData: any[] = [];
      if (newFaqs.length > 0) {
        const { data: insertedFaqs, error: faqError } = await supabase
          .from('faqs')
          .insert(newFaqs)
          .select();
        
        if (faqError) {
          console.error('[POPULATE] FAQ error:', faqError);
          throw new Error(`FAQs: ${faqError.message}`);
        }
        faqData = insertedFaqs || [];
      }
      results.faqs = faqData.length;

      // 6. Populate Coupons
      console.log('[POPULATE] Creating coupons...');
      const coupons = [
        {
          code: "WELCOME10",
          name: "Welcome Discount",
          description: "10% off your first order",
          type: "percentage",
          value: 10.00,
          condition: { type: "minimum_amount", minimumAmount: 0 },
          limit: { type: "usage", maxUsage: null, currentUsage: 0 },
          is_active: true,
        },
        {
          code: "SUMMER20",
          name: "Summer Sale",
          description: "20% off summer collection",
          type: "percentage",
          value: 20.00,
          condition: { type: "minimum_amount", minimumAmount: 50 },
          limit: { type: "usage", maxUsage: 100, currentUsage: 0 },
          is_active: true,
        },
        {
          code: "FREESHIP",
          name: "Free Shipping",
          description: "Free shipping on orders over $75",
          type: "free_delivery",
          value: 0,
          condition: { type: "minimum_amount", minimumAmount: 75 },
          limit: { type: "none" },
          is_active: true,
        },
      ];

      const couponsSnakeCase = coupons.map((coupon: any) => {
        const converted = toSnakeCase(coupon);
        // Keep condition and limit as JSONB objects (Supabase will handle conversion)
        converted.condition = coupon.condition;
        converted.limit = coupon.limit;
        return converted;
      });

      const { data: couponData, error: couponError } = await supabase
        .from('coupons')
        .upsert(couponsSnakeCase, { onConflict: 'code' })
        .select();

      if (couponError) {
        console.error('[POPULATE] Coupon error:', couponError);
        console.error('[POPULATE] Coupon error details:', JSON.stringify(couponError, null, 2));
        throw new Error(`Coupons: ${couponError.message}`);
      }
      results.coupons = couponData?.length || 0;
      console.log('[POPULATE] Coupons created:', results.coupons);

      // 7. Populate Reviews (if we have products)
      if (productData && productData.length > 0) {
        console.log('[POPULATE] Creating reviews...');
        const reviews = [
          {
            product_id: productData[0].id,
            user_name: "Sarah Johnson",
            rating: 5,
            comment: "Absolutely love this t-shirt! The quality is excellent and it's so comfortable. Will definitely buy more.",
          },
          {
            product_id: productData[0].id,
            user_name: "Mike Chen",
            rating: 4,
            comment: "Great quality and fit. Only wish there were more color options.",
          },
          {
            product_id: productData[1]?.id,
            user_name: "Emily Davis",
            rating: 5,
            comment: "This dress is gorgeous! Perfect for summer events. The fit is amazing and the material is high quality.",
          },
          {
            product_id: productData[2]?.id,
            user_name: "James Wilson",
            rating: 4,
            comment: "Really comfortable jeans. The stretch is perfect and they fit true to size.",
          },
        ].filter(r => r.product_id);

        if (reviews.length > 0) {
          const { data: reviewData, error: reviewError } = await supabase
            .from('reviews')
            .insert(reviews)
            .select();

          if (reviewError) {
            console.error('[POPULATE] Review error:', reviewError);
            console.error('[POPULATE] Review error details:', JSON.stringify(reviewError, null, 2));
            throw new Error(`Reviews: ${reviewError.message}`);
          }
          results.reviews = reviewData?.length || 0;
          console.log('[POPULATE] Reviews created:', results.reviews);
        } else {
          results.reviews = 0;
          console.log('[POPULATE] No reviews created (no products available)');
        }
      }

      return addSecurityHeaders(NextResponse.json({
        success: true,
        message: "Sample data populated successfully!",
        results,
      }));

    } catch (error: any) {
      console.error('[POPULATE] Error:', error);
      return addSecurityHeaders(NextResponse.json({
        success: false,
        error: 'Failed to populate sample data',
        message: error.message,
      }, { status: 500 }));
    }
  });

  return handler(request);
}

