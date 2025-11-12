
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
// Firebase types not needed since we're using local file storage
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { SimpleSidebarProvider, SimpleSidebar, SimpleSidebarHeader, SimpleSidebarContent, SimpleSidebarMenu, SimpleSidebarMenuItem, SimpleSidebarInset, SimpleSidebarTrigger } from '@/components/ui/simple-sidebar';

import { Package, ShoppingCart, ListOrdered, Users, Loader2, Tag, Layers, Archive, LayoutDashboard, Settings, BellRing, KeyRound, Home, Image as ImageIcon, Code, TicketPercent, Database, RefreshCcw, Star, FileText, Palette, Ticket } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Product, Order, OrderStatus, Category, Collection, Drop, CategoryDataInput, CollectionDataInput, DropDataInput, SiteSettings, UserData, DashboardStats, SalesData, TopProduct, OrderItem, Review, OrderSortOption, ProductSortOption } from '@/types';
import { useToast } from "@/hooks/use-toast";

import { subDays, format, eachDayOfInterval, startOfDay } from 'date-fns';
import { generateKeywords } from '@/lib/utils';


import { getProducts, addProduct, updateProduct, deleteProduct } from '@/services/productService';
import { getOrders, updateOrderStatus as updateOrderStatusService, addOrder } from '@/services/orderService';
import { getCategories, addCategory, updateCategory, deleteCategory } from '@/services/categoryService';
import { getCollections, addCollection, updateCollection, deleteCollection } from '@/services/collectionService';
import { getDrops, addDrop, updateDrop, deleteDrop } from '@/services/dropService';
import { getSiteSettings, getHomepageConfig, updateHomepageConfig, updateSiteSettings } from '@/services/homepageConfigService';
import { getUsers, updateUserRole as updateUserRoleService } from '@/services/userDataService';
import { getAllReviews, deleteReview as deleteReviewService } from '@/services/reviewService';


import { ProductTable } from '@/components/admin/ProductTable';
import { ProductForm } from '@/components/admin/ProductForm';
import { OrderTable } from '@/components/admin/OrderTable';
import { OrderDetailsDialog } from '@/components/admin/OrderDetailsDialog';
import { CategoryTable } from '@/components/admin/CategoryTable';
import { CategoryDialog } from '@/components/admin/CategoryDialog';
import { CollectionTable } from '@/components/admin/CollectionTable';
import { CollectionDialog } from '@/components/admin/CollectionDialog';
import { DropTable } from '@/components/admin/DropTable';
import { DropDialog } from '@/components/admin/DropDialog';
import { HomepageCustomizationForm } from '@/components/admin/HomepageCustomizationForm';
import { SiteBannerForm } from '@/components/admin/SiteBannerForm';
import { HeaderCustomizationForm } from '@/components/admin/HeaderCustomizationForm';
import { ContactInfoForm } from '@/components/admin/ContactInfoForm';
import { FaqsManager } from '@/components/admin/FaqsManager';
import { FooterCustomizationForm } from '@/components/admin/FooterCustomizationForm';
import { DevModeSettingsForm } from '@/components/admin/DevModeSettingsForm';
import { UserTable } from '@/components/admin/UserTable';
import { MediaGalleryManager } from '@/components/admin/MediaGalleryManager';
import { DashboardAnalytics } from '@/components/admin/DashboardAnalytics';
import { DataManager } from '@/components/admin/DataManager';
import { ReviewTable } from '@/components/admin/ReviewTable';
import { PageContentManager } from '@/components/admin/PageContentManager';
import { ThemeSelectorForm } from '@/components/admin/ThemeSelectorForm';
import { CouponManager } from '@/components/admin/CouponManager';

type AdminView = 'dashboard' | 'products' | 'orders' | 'users' | 'reviews' | 'categories' | 'collections' | 'drops' | 'coupons' | 'media' | 'homepage-layout' | 'site-configuration' | 'page-content' | 'data-management' | 'theme';

const adminNavItems = [
    { view: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { view: 'orders', label: 'Orders', icon: ListOrdered },
    { view: 'products', label: 'Products', icon: Package },
    { view: 'coupons', label: 'Coupons', icon: Ticket },
    { view: 'media', label: 'Media', icon: ImageIcon },
    { view: 'users', label: 'Users', icon: Users },
    { view: 'reviews', label: 'Reviews', icon: Star },
    { view: 'theme', label: 'Theme', icon: Palette },
    { view: 'categories', label: 'Categories', icon: Tag },
    { view: 'collections', label: 'Collections', icon: Layers },
    { view: 'drops', label: 'Drops', icon: Archive },
    { view: 'homepage-layout', label: 'Homepage Layout', icon: LayoutDashboard },
    { view: 'site-configuration', label: 'Site Config', icon: Settings },
    { view: 'page-content', label: 'Page Content', icon: FileText },
    { view: 'data-management', label: 'Data Management', icon: Database },
];


async function getDashboardAnalyticsClient() {
    
    // In a real app, you'd fetch this from a proper analytics service or DB query
    // For now, we use mock data or simple calculations from local files
    const { orders: allOrders } = await getOrders({ sort: 'date-desc' }, 1, 1000); // Get all orders for stats
    const { products: allProducts } = await getProducts(1, 1000, { sort: 'createdAt-desc' }); // Get all products
    const { users: allUsers } = await getUsers(1, 1000); // Get all users


    const recentOrdersData = allOrders.filter(o => new Date(o.createdAt || o.date) >= subDays(new Date(), 30));

    const totalRevenue = recentOrdersData.reduce((sum, order) => sum + order.totalAmount, 0);
    const totalSales = recentOrdersData.length;
    const newCustomers = allUsers.filter(u => new Date(u.createdAt || 0) >= subDays(new Date(), 30)).length;
    const totalProducts = allProducts.length;

    const salesByDay: { [key: string]: number } = {};
    recentOrdersData.forEach(order => {
      if (order.date) {
        const orderDate = format(new Date(order.date), 'MMM d');
        salesByDay[orderDate] = (salesByDay[orderDate] || 0) + order.totalAmount;
      }
    });

    const intervalDays = eachDayOfInterval({ start: subDays(new Date(), 30), end: new Date() });
    const salesData: SalesData[] = intervalDays.map(day => {
        const formattedDate = format(day, 'MMM d');
        return {
            date: formattedDate,
            total: salesByDay[formattedDate] || 0,
        };
    });

    const recentOrders = allOrders.slice(0, 5);

    const productSales: { [productId: string]: { name: string, totalSold: number } } = {};

    allOrders.forEach(order => {
        order.items.forEach(item => {
            if (productSales[item.productId]) {
                productSales[item.productId].totalSold += item.quantity;
            } else {
                productSales[item.productId] = {
                    name: item.productName,
                    totalSold: item.quantity,
                };
            }
        });
    });

    const topProducts: TopProduct[] = Object.entries(productSales)
      .map(([productId, data]) => ({ productId, ...data }))
      .sort((a, b) => b.totalSold - a.totalSold)
      .slice(0, 5);

    const stats: DashboardStats = {
      totalRevenue,
      totalSales,
      newCustomers,
      totalProducts,
    };

    return { stats, salesData, recentOrders, topProducts };
}


export default function AdminPage() {
  const { currentUser, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [currentView, setCurrentView] = useState<AdminView>('dashboard');
  
  const [productsLoading, setProductsLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [collectionsLoading, setCollectionsLoading] = useState(true);
  const [dropsLoading, setDropsLoading] = useState(true);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [siteSettingsLoading, setSiteSettingsLoading] = useState(false);
  const [currentSiteSettings, setCurrentSiteSettings] = useState<SiteSettings | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [productSort, setProductSort] = useState<ProductSortOption>('createdAt-desc');
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{id: string, name: string, type: 'product' | 'category' | 'collection' | 'drop' | 'review'} | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [orderSort, setOrderSort] = useState<OrderSortOption>('date-desc');
  const [orderSearchTerm, setOrderSearchTerm] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [isOrderDetailsOpen, setIsOrderDetailsOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null);
  
  const [collectionsList, setCollectionsList] = useState<Collection[]>([]);
  const [isCollectionDialogOpen, setIsCollectionDialogOpen] = useState(false);
  const [collectionToEdit, setCollectionToEdit] = useState<Collection | null>(null);

  const [drops, setDrops] = useState<Drop[]>([]);
  const [isDropDialogOpen, setIsDropDialogOpen] = useState(false);
  const [dropToEdit, setDropToEdit] = useState<Drop | null>(null);

  const [users, setUsers] = useState<UserData[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewSearchTerm, setReviewSearchTerm] = useState('');
  const [reviewRatingFilter, setReviewRatingFilter] = useState<'all' | '5' | '4' | '3' | '2' | '1'>('all');
  const [reviewSort, setReviewSort] = useState<'date-desc' | 'date-asc' | 'rating-desc' | 'rating-asc'>('date-desc');

  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [salesData, setSalesData] = useState<SalesData[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  
  const [pagination, setPagination] = useState({
    products: { page: 1, totalPages: 1 },
    orders: { page: 1, totalPages: 1 },
    users: { page: 1, totalPages: 1 },
    categories: { page: 1, totalPages: 1 },
    collections: { page: 1, totalPages: 1 },
    drops: { page: 1, totalPages: 1 },
    reviews: { page: 1, totalPages: 1 },
  });

  const loadDashboardData = async () => {
    setDashboardLoading(true);
    try {
      const { stats, salesData, recentOrders, topProducts } = await getDashboardAnalyticsClient();
      setDashboardStats(stats);
      setSalesData(salesData);
      setRecentOrders(recentOrders);
      setTopProducts(topProducts);
    } catch (error) {
      console.error("Error fetching dashboard analytics:", error);
      toast({ title: "Error Loading Dashboard", description: `Could not load analytics data. ${ (error as Error).message }`, variant: "destructive", duration: 7000 });
      setDashboardStats(null); // Ensure dashboard shows error state
    } finally {
      setDashboardLoading(false);
    }
  };


  useEffect(() => {
    if (!authLoading) {
      if (!currentUser) {
        router.push('/login?redirect=/admin');
      } else {
        // Check role (case-insensitive)
        const userRole = currentUser.role?.toLowerCase();
        const isAdmin = userRole === 'admin' || userRole === 'super_admin';
        
        if (!isAdmin) {
          console.warn('[ADMIN] Access denied. User role:', currentUser.role, 'User:', currentUser.email);
          toast({ title: "Access Denied", description: "You do not have admin privileges.", variant: "destructive" });
          router.push('/');
        } else {
          // User is admin or super_admin, load initial dashboard data
          loadDashboardData();
        }
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, authLoading, router]);

  const handleViewChange = (view: AdminView) => {
    setCurrentView(view);
    // When changing views, load the first page of the relevant data if it hasn't been loaded yet.
    switch (view) {
      case 'dashboard':
        if (!dashboardStats) loadDashboardData();
        break;
      case 'products':
        if (products.length === 0) loadProducts();
        break;
      case 'orders':
        if (orders.length === 0) loadOrders();
        break;
      case 'categories':
        if (categories.length === 0) loadCategories();
        break;
      case 'collections':
        if (collectionsList.length === 0) loadCollections();
        break;
      case 'drops':
        if (drops.length === 0) loadDrops();
        break;
      case 'users':
        if (users.length === 0) loadUsers();
        break;
      case 'reviews':
        if (reviews.length === 0) loadReviews();
        break;
      case 'theme':
      case 'site-configuration':
      case 'homepage-layout':
      case 'page-content':
        if (!currentSiteSettings) loadSiteSettings();
        break;
      default:
        break;
    }
  };


  const loadSiteSettings = async () => {
    setSiteSettingsLoading(true);
    try {
      const settings = await getSiteSettings();
      setCurrentSiteSettings(settings);
    } catch (error) {
      toast({ title: "Error loading site settings", description: (error as Error).message, variant: "destructive" });
      setCurrentSiteSettings(null);
    } finally {
      setSiteSettingsLoading(false);
    }
  };

  const loadProducts = async (page = 1) => {
      setProductsLoading(true);
      try {
          const filters: any = { 
            sort: productSort,
            status: productStatusFilter,
          };
          if (productSearchTerm) {
            filters.searchTerm = productSearchTerm;
          }
          const { products: fetchedProducts, totalPages } = await getProducts(page, 10, filters);
          setProducts(fetchedProducts);
          setPagination(prev => ({...prev, products: { page, totalPages }}));
      } catch (e) {
          toast({ title: "Error fetching products", description: (e as Error).message, variant: "destructive"});
          setProducts([]);
      } finally {
          setProductsLoading(false);
      }
  };

  useEffect(() => {
    if (currentView === 'products') {
        const debounce = setTimeout(() => {
            loadProducts(1);
        }, 300);
        return () => clearTimeout(debounce);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productSort, productSearchTerm, productStatusFilter]);

  const loadOrders = async (page = 1) => {
      setOrdersLoading(true);
      try {
          const filters: any = { 
            sort: orderSort, 
            searchTerm: orderSearchTerm,
            status: orderStatusFilter !== 'all' ? orderStatusFilter : undefined,
          };
          const { orders: fetchedOrders, totalPages } = await getOrders(filters, page, 10);
          setOrders(fetchedOrders);
          setPagination(prev => ({...prev, orders: { page, totalPages }}));
      } catch (e) {
          toast({ title: "Error fetching orders", description: (e as Error).message, variant: "destructive"});
          setOrders([]);
      } finally {
          setOrdersLoading(false);
      }
  };

  useEffect(() => {
    if (currentView === 'orders') {
        const debounce = setTimeout(() => {
            loadOrders(1);
        }, 300); // Debounce search input
        return () => clearTimeout(debounce);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderSort, orderSearchTerm, orderStatusFilter]);
  
  const loadCategories = async (page = 1) => {
      setCategoriesLoading(true);
      try {
          const { categories: fetched } = await getCategories(page, 10);
          setCategories(fetched);
          // Calculate totalPages based on fetched data (simplified for local storage)
          const totalPages = 1; // Since local storage returns all items
          setPagination(prev => ({...prev, categories: { page, totalPages }}));
      } catch(e) {
          toast({ title: "Error fetching categories", description: (e as Error).message, variant: "destructive"});
          setCategories([]);
      } finally {
          setCategoriesLoading(false);
      }
  }

  const loadCollections = async (page = 1) => {
      setCollectionsLoading(true);
      try {
          const { collections: fetched } = await getCollections(page, 10);
          setCollectionsList(fetched);
          // Calculate totalPages based on fetched data (simplified for local storage)
          const totalPages = 1; // Since local storage returns all items
          setPagination(prev => ({...prev, collections: { page, totalPages }}));
      } catch(e) {
          toast({ title: "Error fetching collections", description: (e as Error).message, variant: "destructive"});
          setCollectionsList([]);
      } finally {
          setCollectionsLoading(false);
      }
  }

  const loadDrops = async (page = 1) => {
      setDropsLoading(true);
      try {
          const { drops: fetched } = await getDrops(page, 10);
          setDrops(fetched);
          // Calculate totalPages based on fetched data (simplified for local storage)
          const totalPages = 1; // Since local storage returns all items
          setPagination(prev => ({...prev, drops: { page, totalPages }}));
      } catch(e) {
          toast({ title: "Error fetching drops", description: (e as Error).message, variant: "destructive"});
          setDrops([]);
      } finally {
          setDropsLoading(false);
      }
  }
  
  const loadUsers = async (page = 1) => {
      setUsersLoading(true);
      try {
          const { users: fetched } = await getUsers(page, 10);
          setUsers(fetched);
          // Calculate totalPages based on fetched data (simplified for local storage)
          const totalPages = 1; // Since local storage returns all items
          setPagination(prev => ({...prev, users: { page, totalPages }}));
      } catch(e) {
          toast({ title: "Error fetching users", description: (e as Error).message, variant: "destructive"});
          setUsers([]);
      } finally {
          setUsersLoading(false);
      }
  }

  const loadReviews = async (page = 1) => {
    setReviewsLoading(true);
    try {
        const fetchedReviews = await getAllReviews();
        // Client-side filtering and sorting for reviews
        let filtered = fetchedReviews;
        
        // Apply search filter
        if (reviewSearchTerm) {
          const searchLower = reviewSearchTerm.toLowerCase();
          filtered = filtered.filter(review => 
            (review.displayName || review.userName || '').toLowerCase().includes(searchLower) ||
            review.productId?.toLowerCase().includes(searchLower) ||
            (review.comment || review.text || '').toLowerCase().includes(searchLower)
          );
        }
        
        // Apply rating filter
        if (reviewRatingFilter !== 'all') {
          filtered = filtered.filter(review => review.rating === parseInt(reviewRatingFilter));
        }
        
        // Apply sorting
        filtered.sort((a, b) => {
          switch (reviewSort) {
            case 'date-desc':
              return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
            case 'date-asc':
              return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
            case 'rating-desc':
              return (b.rating || 0) - (a.rating || 0);
            case 'rating-asc':
              return (a.rating || 0) - (b.rating || 0);
            default:
              return 0;
          }
        });
        
        // Pagination (client-side)
        const pageSize = 10;
        const totalPages = Math.ceil(filtered.length / pageSize);
        const startIndex = (page - 1) * pageSize;
        const paginatedReviews = filtered.slice(startIndex, startIndex + pageSize);
        
        setReviews(paginatedReviews);
        setPagination(prev => ({...prev, reviews: { page, totalPages: totalPages || 1 }}));
    } catch (error) {
        toast({ title: "Error fetching reviews", description: (error as Error).message, variant: "destructive" });
        setReviews([]);
    } finally {
        setReviewsLoading(false);
    }
  };
  
  useEffect(() => {
    if (currentView === 'reviews') {
      const debounce = setTimeout(() => {
        loadReviews(1);
      }, 300);
      return () => clearTimeout(debounce);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewSearchTerm, reviewRatingFilter, reviewSort]);

  const handleUpdateUserRole = async (userId: string, newRole: 'user' | 'admin' | 'super_admin') => {
    if (currentUser?.role?.toLowerCase() !== 'admin' && currentUser?.role?.toLowerCase() !== 'super_admin') {
      toast({ title: "Permission Denied", variant: "destructive" });
      return;
    }
    try {
      await updateUserRoleService(userId, newRole, currentUser?.role as 'user' | 'admin' | 'super_admin');
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user.id === userId ? { ...user, role: newRole, updatedAt: new Date() } : user
        )
      );
    } catch (error) {
      console.error("Failed to update user role:", error);
      toast({ 
        title: "Error", 
        description: (error as Error).message, 
        variant: "destructive" 
      });
      throw error;
    }
  };

  const handleSaveProduct = async (productData: Product, status: 'draft' | 'published') => {
    setFormSubmitting(true);
    const isEditing = !!productData.id;
  
    try {
      if (isEditing) {
        await updateProduct(productData.id, productData);
      } else {
        const newProduct = await addProduct(productData);
        productData.id = newProduct.id; // update for local state
      }
  
      toast({ title: `Product ${status === 'published' ? 'Published' : 'Saved as Draft'}` });
      
      // Update local state
      await loadProducts(pagination.products.page);
  
      setIsProductFormOpen(false);
      setProductToEdit(null);
    } catch (error) {
      console.error("Error saving product:", error);
      toast({ title: "Error Saving Product", description: (error as Error).message, variant: "destructive" });
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDeleteProduct = (product: Product) => { 
    if (currentUser?.role?.toLowerCase() !== 'admin' && currentUser?.role?.toLowerCase() !== 'super_admin') { return; }
    setItemToDelete({id: product.id, name: product.name, type: 'product'});
    setIsDeleteConfirmOpen(true);
  };
  
  const handleBulkDeleteProducts = async (productIds: string[]) => {
    setFormSubmitting(true);
    try {
      for (const id of productIds) {
        await deleteProduct(id);
      }
      toast({ title: "Products Deleted", description: `${productIds.length} product(s) deleted successfully` });
      await loadProducts(pagination.products.page);
    } catch (error) {
      toast({ title: "Error", description: (error as Error).message, variant: "destructive" });
      throw error;
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleBulkUpdateProductStatus = async (productIds: string[], status: 'published' | 'draft') => {
    setFormSubmitting(true);
    try {
      for (const id of productIds) {
        const product = products.find(p => p.id === id);
        if (product) {
          await updateProduct(id, { ...product, status });
        }
      }
      toast({ title: "Products Updated", description: `${productIds.length} product(s) ${status === 'published' ? 'published' : 'moved to draft'} successfully` });
      await loadProducts(pagination.products.page);
    } catch (error) {
      toast({ title: "Error", description: (error as Error).message, variant: "destructive" });
      throw error;
    } finally {
      setFormSubmitting(false);
    }
  };
  
  const handleAddProduct = () => { setProductToEdit(null); setIsProductFormOpen(true); };
  const handleEditProduct = (product: Product) => { setProductToEdit(product); setIsProductFormOpen(true); };

  const handleSaveCategory = async (data: CategoryDataInput, id?: string) => {
    if (data.status === 'published' && !data.name.trim()) {
      toast({ title: "Validation Error", description: "Category name is required to publish.", variant: "destructive" });
      return;
    }
    setFormSubmitting(true);
    try {
      if (id) {
        await updateCategory(id, data);
      } else {
        await addCategory(data);
      }
      toast({title: `Category ${data.status === 'published' ? 'Published' : 'Saved'}`});
      setIsCategoryDialogOpen(false); setCategoryToEdit(null);
      await loadCategories(pagination.categories.page);
    } catch (e) { toast({title: "Error Saving Category", description: (e as Error).message, variant: "destructive"});
    } finally { setFormSubmitting(false); }
  };
  const handleAddCategory = () => { setCategoryToEdit(null); setIsCategoryDialogOpen(true); };
  const handleEditCategory = (category: Category) => { setCategoryToEdit(category); setIsCategoryDialogOpen(true); };
  const handleDeleteCategory = (category: Category) => {
    setItemToDelete({id: category.id, name: category.name, type: 'category'});
    setIsDeleteConfirmOpen(true);
  };

  const handleSaveCollection = async (data: CollectionDataInput, id?: string) => {
    if (data.status === 'published' && !data.name.trim()) {
      toast({ title: "Validation Error", description: "Collection name is required to publish.", variant: "destructive" });
      return;
    }
    setFormSubmitting(true);
    try {
       if (id) {
        await updateCollection(id, data);
      } else {
        await addCollection(data);
      }
      toast({title: `Collection ${data.status === 'published' ? 'Published' : 'Saved'}`});
      setIsCollectionDialogOpen(false); setCollectionToEdit(null);
      await loadCollections(pagination.collections.page);
    } catch (e) { toast({title: "Error Saving Collection", description: (e as Error).message, variant: "destructive"});
    } finally { setFormSubmitting(false); }
  };
  const handleAddCollection = () => { setCollectionToEdit(null); setIsCollectionDialogOpen(true); };
  const handleEditCollection = (collection: Collection) => { setCollectionToEdit(collection); setIsCollectionDialogOpen(true); };
  const handleDeleteCollection = (collection: Collection) => {
    setItemToDelete({id: collection.id, name: collection.name, type: 'collection'});
    setIsDeleteConfirmOpen(true);
  };

  const handleSaveDrop = async (data: DropDataInput, id?: string) => {
    if (data.status === 'published' && !data.name.trim()) {
      toast({ title: "Validation Error", description: "Drop name is required to publish.", variant: "destructive" });
      return;
    }
    setFormSubmitting(true);
    try {
      if (id) {
        await updateDrop(id, data);
      } else {
        await addDrop(data);
      }
      toast({title: `Drop ${data.status === 'published' ? 'Published' : 'Saved'}`});
      setIsDropDialogOpen(false); setDropToEdit(null);
      await loadDrops(pagination.drops.page);
    } catch (e) { toast({title: "Error Saving Drop", description: (e as Error).message, variant: "destructive"});
    } finally { setFormSubmitting(false); }
  };
  const handleAddDrop = () => { setDropToEdit(null); setIsDropDialogOpen(true); };
  const handleEditDrop = (drop: Drop) => { setDropToEdit(drop); setIsDropDialogOpen(true); };
  const handleDeleteDrop = (drop: Drop) => {
    setItemToDelete({id: drop.id, name: drop.name, type: 'drop'});
    setIsDeleteConfirmOpen(true);
  };

  const handleDeleteReview = (review: Review) => {
    setItemToDelete({id: review.id, name: `Review by ${review.displayName}`, type: 'review'});
    setIsDeleteConfirmOpen(true);
  };

  const handleBulkDeleteReviews = async (reviewIds: string[]) => {
    setFormSubmitting(true);
    try {
      for (const id of reviewIds) {
        await deleteReviewService(id);
      }
      toast({ title: "Reviews Deleted", description: `${reviewIds.length} review(s) deleted successfully` });
      await loadReviews(pagination.reviews.page);
    } catch (error) {
      toast({ title: "Error", description: (error as Error).message, variant: "destructive" });
      throw error;
    } finally {
      setFormSubmitting(false);
    }
  };

  const confirmDeleteItem = async () => { 
    if (!itemToDelete) return;
    setFormSubmitting(true);

    try {
      switch (itemToDelete.type) {
        case 'product': 
          await deleteProduct(itemToDelete.id);
          await loadProducts(pagination.products.page);
          break;
        case 'category': 
          await deleteCategory(itemToDelete.id);
          await loadCategories(pagination.categories.page);
          break;
        case 'collection': 
          await deleteCollection(itemToDelete.id);
          await loadCollections(pagination.collections.page);
          break;
        case 'drop': 
          await deleteDrop(itemToDelete.id);
          await loadDrops(pagination.drops.page);
          break;
        case 'review':
            await deleteReviewService(itemToDelete.id);
            await loadReviews(pagination.reviews.page);
            break;
      }
      toast({ title: `${itemToDelete.type.charAt(0).toUpperCase() + itemToDelete.type.slice(1)} Deleted` });
    } catch (error) {
      toast({ title: `Error Deleting ${itemToDelete.type}`, description: (error as Error).message, variant: "destructive" });
    } finally {
      setFormSubmitting(false);
      setIsDeleteConfirmOpen(false);
      setItemToDelete(null);
    }
  };
  
  const handleViewOrder = (order: Order) => { setSelectedOrder(order); setIsOrderDetailsOpen(true); };
  
  const handleBulkUpdateOrderStatus = async (orderIds: string[], status: OrderStatus) => {
    setFormSubmitting(true);
    try {
      for (const id of orderIds) {
        await updateOrderStatusService(id, status);
      }
      toast({ title: "Orders Updated", description: `${orderIds.length} order(s) updated to ${status} successfully` });
      await loadOrders(pagination.orders.page);
    } catch (error) {
      toast({ title: "Error", description: (error as Error).message, variant: "destructive" });
      throw error;
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: OrderStatus, courierDetails?: string) => {
    setFormSubmitting(true);
    try {
      const originalOrder = orders.find(o => o.id === orderId);
      if (!originalOrder) throw new Error("Order not found");

      await updateOrderStatusService(orderId, newStatus, courierDetails);
      
      setOrders(orders.map(o => (o.id === orderId ? { ...o, status: newStatus, courierDetails, updatedAt: new Date() } : o)));
      toast({ title: 'Order Status Updated' });
      
      setIsOrderDetailsOpen(false);
    } catch (error) {
      toast({ title: 'Error Updating Status', description: (error as Error).message, variant: 'destructive' });
    } finally {
      setFormSubmitting(false);
    }
  };

  if (authLoading || (!currentUser && !authLoading)) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <div className="text-center">
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
            <p className="mt-4 font-semibold text-primary">Loading Admin Panel...</p>
        </div>
      </div>
    );
  }
  // Check role (case-insensitive)
  const userRole = currentUser?.role?.toLowerCase();
  const isAdmin = userRole === 'admin' || userRole === 'super_admin';
  
  if (currentUser && !isAdmin) {
    console.warn('[ADMIN] Access denied at render. User role:', currentUser.role, 'User:', currentUser.email);
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <div className="text-center">
          <p>Access Denied.</p>
          <p className="text-sm text-muted-foreground mt-2">Your role: {currentUser.role || 'none'}</p>
          <Button onClick={() => router.push('/')} className="mt-4">Go to Homepage</Button>
        </div>
      </div>
    );
  }
  
  const renderDashboard = () => (
    <DashboardAnalytics
      stats={dashboardStats}
      salesData={salesData}
      recentOrders={recentOrders}
      topProducts={topProducts}
      loading={dashboardLoading}
      onViewOrder={handleViewOrder}
    />
  );

  const renderSiteConfigurationView = () => {
    if (siteSettingsLoading || !currentSiteSettings) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[300px]">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">Loading site settings...</p>
            </div>
        );
    }
    return (
      <div className="space-y-8">
        <SiteBannerForm 
            initialSettings={{siteBannerText: currentSiteSettings.siteBannerText, showSiteBanner: currentSiteSettings.showSiteBanner}} 
            onSaveSuccess={loadSiteSettings}
            isSubmittingParent={formSubmitting}
        />
        <HeaderCustomizationForm onSaveSuccess={loadSiteSettings} isSubmittingParent={formSubmitting} />
        <ContactInfoForm 
            initialContactInfo={currentSiteSettings.contactInfo} 
            onSaveSuccess={loadSiteSettings}
            isSubmittingParent={formSubmitting}
        />
        <FaqsManager /> 
        <FooterCustomizationForm onSaveSuccess={loadSiteSettings} isSubmittingParent={formSubmitting} />
        <DevModeSettingsForm
            initialSettings={{ developerMode_disableCache: currentSiteSettings.developerMode_disableCache }}
            onSaveSuccess={loadSiteSettings}
            isSubmittingParent={formSubmitting}
        />
      </div>
    );
  };
  
  const viewTitles: Record<AdminView, string> = {
    dashboard: "Admin Dashboard",
    products: "Product Management",
    orders: "Order Management",
    users: "User Management",
    reviews: "Review Management",
    media: "Media Library",
    categories: "Category Management",
    collections: "Collection Management",
    drops: "Drop Management",
    coupons: "Coupon Management",
    theme: "Store Theme",
    'homepage-layout': "Homepage Layout Customization",
    'site-configuration': "General Site Configuration",
    'page-content': "Page Content Management",
    'data-management': "Data Management",
  };
  
  const viewDescriptions: Record<AdminView, string> = {
      dashboard: "Store overview and performance analytics.",
      products: "Add, edit, view, and delete products.",
      orders: "View and manage customer orders.",
      users: "View and manage user accounts and roles.",
      reviews: "Moderate and delete customer reviews.",
      media: "Upload and manage your site's images.",
      categories: "Define and manage product categories.",
      collections: "Curate and manage product collections.",
      drops: "Organize and manage product drops or seasonal releases.",
      coupons: "Create and manage discount coupons with conditions and limits.",
      theme: "Select the visual theme for your entire website.",
      'homepage-layout': "Customize what sections appear on your store's homepage.",
      'site-configuration': "Manage site-wide banner, header/footer, contact details, FAQs, and order notifications.",
      'page-content': "Edit the text content for various pages on your site.",
      'data-management': "Import, export, and backup your store's data.",
  };

  const renderView = () => {
    switch (currentView) {
      case 'products':
        return ( <ProductTable 
          products={products} 
          onAddProduct={handleAddProduct} 
          onEditProduct={handleEditProduct} 
          onDeleteProduct={handleDeleteProduct}
          onBulkDelete={handleBulkDeleteProducts}
          onBulkUpdateStatus={handleBulkUpdateProductStatus}
          isLoading={productsLoading && products.length === 0} 
          pagination={pagination.products} 
          onPageChange={loadProducts} 
          onSortChange={setProductSort} 
          currentSort={productSort}
          searchTerm={productSearchTerm}
          onSearchTermChange={setProductSearchTerm}
          statusFilter={productStatusFilter}
          onStatusFilterChange={setProductStatusFilter}
        /> );
      case 'orders':
        return ( <OrderTable 
          orders={orders} 
          onViewOrder={handleViewOrder}
          onBulkUpdateStatus={handleBulkUpdateOrderStatus}
          isLoading={ordersLoading && orders.length === 0} 
          pagination={pagination.orders} 
          onPageChange={loadOrders} 
          onSortChange={setOrderSort} 
          currentSort={orderSort} 
          searchTerm={orderSearchTerm} 
          onSearchTermChange={setOrderSearchTerm}
          statusFilter={orderStatusFilter}
          onStatusFilterChange={setOrderStatusFilter}
        /> );
      case 'categories':
        return (<CategoryTable categories={categories} onAddCategory={handleAddCategory} onEditCategory={handleEditCategory} onDeleteCategory={handleDeleteCategory} isLoading={categoriesLoading && categories.length === 0} pagination={pagination.categories} onPageChange={loadCategories} />);
      case 'collections':
        return (<CollectionTable collections={collectionsList} onAddCollection={handleAddCollection} onEditCollection={handleEditCollection} onDeleteCollection={handleDeleteCollection} isLoading={collectionsLoading && collectionsList.length === 0} pagination={pagination.collections} onPageChange={loadCollections} />);
      case 'drops':
        return (<DropTable drops={drops} onAddDrop={handleAddDrop} onEditDrop={handleEditDrop} onDeleteDrop={handleDeleteDrop} isLoading={dropsLoading && drops.length === 0} pagination={pagination.drops} onPageChange={loadDrops} />);
      case 'coupons':
        return <CouponManager />;
      case 'media':
        return <MediaGalleryManager />;
      case 'homepage-layout':
        return <HomepageCustomizationForm />;
      case 'site-configuration':
        return renderSiteConfigurationView();
      case 'page-content':
        return <PageContentManager />;
      case 'data-management':
        return <DataManager />;
      case 'users':
        return (<UserTable users={users} onUpdateRole={handleUpdateUserRole} isLoading={usersLoading && users.length === 0} pagination={pagination.users} onPageChange={loadUsers} />);
      case 'reviews':
        return (<ReviewTable 
          reviews={reviews} 
          onDeleteReview={handleDeleteReview}
          onBulkDelete={handleBulkDeleteReviews}
          isLoading={reviewsLoading} 
          pagination={pagination.reviews} 
          onPageChange={loadReviews}
          searchTerm={reviewSearchTerm}
          onSearchTermChange={setReviewSearchTerm}
          ratingFilter={reviewRatingFilter}
          onRatingFilterChange={setReviewRatingFilter}
          sortOption={reviewSort}
          onSortChange={setReviewSort}
        />);
      case 'theme':
        if (siteSettingsLoading || !currentSiteSettings) {
            return (
                <div className="flex flex-col items-center justify-center min-h-[300px]">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <p className="mt-4 text-muted-foreground">Loading theme settings...</p>
                </div>
            );
        }
        return <ThemeSelectorForm initialTheme={currentSiteSettings.activeTheme} onSaveSuccess={loadSiteSettings} />
      case 'dashboard': default: return renderDashboard();
    }
  };

  return (
    <SimpleSidebarProvider>
        <SimpleSidebar>
            <SimpleSidebarHeader>
                 <a href="/" className="font-headline text-2xl font-bold text-primary hover:text-antique-gold transition-colors duration-300">
                    BJ CLOTHING
                 </a>
            </SimpleSidebarHeader>
            <SimpleSidebarContent>
                <SimpleSidebarMenu>
                    {adminNavItems.map(item => (
                        <SimpleSidebarMenuItem
                            key={item.view}
                            onClick={() => handleViewChange(item.view as AdminView)}
                            isActive={currentView === item.view}
                        >
                            <item.icon className="h-4 w-4" />
                            <span>{item.label}</span>
                        </SimpleSidebarMenuItem>
                    ))}
                     <SimpleSidebarMenuItem onClick={() => window.location.href = '/'}>
                        <Home className="h-4 w-4" />
                        <span>Main Site</span>
                     </SimpleSidebarMenuItem>
                </SimpleSidebarMenu>
            </SimpleSidebarContent>
        </SimpleSidebar>
        <SimpleSidebarInset>
             <div className="container mx-auto p-4 md:p-8">
                <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <SimpleSidebarTrigger className="md:hidden" />
                        <div>
                        <h1 className="font-headline text-2xl md:text-3xl text-primary">{viewTitles[currentView]}</h1>
                        <p className="text-muted-foreground text-sm md:text-base">{viewDescriptions[currentView]}</p>
                        </div>
                    </div>
                </header>
                <main>
                    {renderView()}
                </main>
            </div>
        </SimpleSidebarInset>
      
        <ProductForm isOpen={isProductFormOpen} onClose={() => setIsProductFormOpen(false)} productToEdit={productToEdit} onSave={handleSaveProduct} isSubmitting={formSubmitting} />
        <OrderDetailsDialog isOpen={isOrderDetailsOpen} onClose={() => setIsOrderDetailsOpen(false)} order={selectedOrder} onUpdateStatus={handleUpdateOrderStatus} isSubmitting={formSubmitting} />
        <CategoryDialog isOpen={isCategoryDialogOpen} onClose={() => setIsCategoryDialogOpen(false)} categoryToEdit={categoryToEdit} onSave={handleSaveCategory} isSubmitting={formSubmitting} />
        <CollectionDialog isOpen={isCollectionDialogOpen} onClose={() => setIsCollectionDialogOpen(false)} collectionToEdit={collectionToEdit} onSave={handleSaveCollection} isSubmitting={formSubmitting} />
        <DropDialog isOpen={isDropDialogOpen} onClose={() => setIsDropDialogOpen(false)} dropToEdit={dropToEdit} onSave={handleSaveDrop} isSubmitting={formSubmitting} />
        
        <AlertDialog open={isDeleteConfirmOpen} onOpenChange={(open) => { if (!open) { setItemToDelete(null); } setIsDeleteConfirmOpen(open);}}>
            <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the {itemToDelete?.type}.
                <br />
                Item: <strong className="mt-2 block">&quot;{itemToDelete?.name}&quot;</strong>
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => { setItemToDelete(null); }} disabled={formSubmitting}>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={confirmDeleteItem} disabled={formSubmitting} className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">
                {formSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Confirm Delete
                </AlertDialogAction>
            </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </SimpleSidebarProvider>
  );
}

