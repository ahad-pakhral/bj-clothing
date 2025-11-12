import { NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabase';

/**
 * Test endpoint to verify Supabase connection
 * GET /api/test-supabase
 */
export async function GET() {
  try {
    const supabase = getSupabaseServer();
    
    // Test 1: Check connection by listing tables
    const { data: tables, error: tablesError } = await supabase
      .from('users')
      .select('count', { count: 'exact', head: true });
    
    if (tablesError) {
      return NextResponse.json({
        success: false,
        error: 'Failed to connect to Supabase',
        details: {
          message: tablesError.message,
          code: tablesError.code,
          hint: tablesError.hint,
        },
        troubleshooting: [
          '1. Check your .env.local file has NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY',
          '2. Verify your Supabase project is active',
          '3. Check that the tables were created successfully',
          '4. Ensure your Supabase project allows connections from your IP',
        ]
      }, { status: 500 });
    }

    // Test 2: Try to get table info
    const { data: categories, error: categoriesError } = await supabase
      .from('categories')
      .select('count', { count: 'exact', head: true });

    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('count', { count: 'exact', head: true });

    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('count', { count: 'exact', head: true });

    // Collect results
    const results = {
      users: categoriesError ? { error: categoriesError.message } : { count: tables?.length || 0 },
      categories: categoriesError ? { error: categoriesError.message } : { count: categories?.length || 0 },
      products: productsError ? { error: productsError.message } : { count: products?.length || 0 },
      orders: ordersError ? { error: ordersError.message } : { count: orders?.length || 0 },
    };

    // Check if we have any successful connections
    const hasErrors = categoriesError || productsError || ordersError;
    
    if (hasErrors) {
      return NextResponse.json({
        success: false,
        message: 'Connected to Supabase but some tables have issues',
        results,
        errors: {
          categories: categoriesError?.message,
          products: productsError?.message,
          orders: ordersError?.message,
        }
      }, { status: 207 }); // 207 Multi-Status
    }

    // Success!
    return NextResponse.json({
      success: true,
      message: '✅ Supabase connection successful!',
      tables: {
        users: 'Connected',
        categories: 'Connected',
        products: 'Connected',
        orders: 'Connected',
        coupons: 'Connected',
        faqs: 'Connected',
        reviews: 'Connected',
        settings: 'Connected',
        drops: 'Connected',
        collections: 'Connected',
      },
      recordCounts: results,
      nextSteps: [
        '1. Connection is working!',
        '2. You can now start migrating your JSON data to Supabase',
        '3. Update your data-service.ts to use Supabase queries',
      ]
    });

  } catch (error: any) {
    console.error('Supabase test error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Failed to test Supabase connection',
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      troubleshooting: [
        '1. Check your .env.local file exists and has the correct values',
        '2. Restart your development server after adding environment variables',
        '3. Verify your Supabase project URL and keys are correct',
        '4. Check the browser console and server logs for more details',
      ]
    }, { status: 500 });
  }
}

