'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { SimpleSelect, SimpleSelectContent, SimpleSelectItem, SimpleSelectTrigger, SimpleSelectValue } from '@/components/ui/simple-select';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SimpleSwitch } from '@/components/ui/simple-switch';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Plus, Edit, Trash2, Ticket, Calendar, Users, Package, Search, X, Check, ArrowDownUp, Power, PowerOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Coupon, CouponInput, CouponType, CouponConditionType, CouponLimitType, Product } from '@/types';
import { getCoupons, addCoupon, updateCoupon, deleteCoupon } from '@/services/couponService';
import { getProducts } from '@/services/productService';
import { format } from 'date-fns';

interface CouponDialogProps {
  isOpen: boolean;
  onClose: () => void;
  couponToEdit?: Coupon | null;
  onSave: () => void;
}

function CouponDialog({ isOpen, onClose, couponToEdit, onSave }: CouponDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [formData, setFormData] = useState<CouponInput>({
    code: '',
    name: '',
    description: '',
    type: 'percentage',
    value: 0,
    condition: { type: 'none' },
    limit: { type: 'none' },
    isActive: true
  });

  useEffect(() => {
    if (couponToEdit) {
      setFormData({
        code: couponToEdit.code,
        name: couponToEdit.name,
        description: couponToEdit.description || '',
        type: couponToEdit.type,
        value: couponToEdit.value,
        condition: couponToEdit.condition,
        limit: couponToEdit.limit,
        isActive: couponToEdit.isActive
      });
    } else {
      setFormData({
        code: '',
        name: '',
        description: '',
        type: 'percentage',
        value: 0,
        condition: { type: 'none' },
        limit: { type: 'none' },
        isActive: true
      });
    }
  }, [couponToEdit, isOpen]);

  // Load products when dialog opens and condition is specific_products
  useEffect(() => {
    if (isOpen && formData.condition.type === 'specific_products' && allProducts.length === 0) {
      loadAllProducts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, formData.condition.type]);

  const loadAllProducts = async () => {
    setLoadingProducts(true);
    try {
      // Fetch all products (using a large page size to get all)
      const { products } = await getProducts(1, 1000, undefined, false);
      setAllProducts(products);
    } catch (error) {
      toast({
        title: 'Error Loading Products',
        description: (error as Error).message,
        variant: 'destructive'
      });
    } finally {
      setLoadingProducts(false);
    }
  };

  const handleProductToggle = (productId: string) => {
    const currentIds = formData.condition.productIds || [];
    const newIds = currentIds.includes(productId)
      ? currentIds.filter(id => id !== productId)
      : [...currentIds, productId];
    
    setFormData(prev => ({
      ...prev,
      condition: {
        ...prev.condition,
        productIds: newIds
      }
    }));
  };

  const filteredProducts = allProducts.filter(product =>
    product.name.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
    product.id.toLowerCase().includes(productSearchTerm.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (couponToEdit) {
        await updateCoupon(couponToEdit.id, formData);
        toast({ title: 'Coupon Updated', description: 'Coupon has been updated successfully.' });
      } else {
        await addCoupon(formData);
        toast({ title: 'Coupon Created', description: 'New coupon has been created successfully.' });
      }
      onSave();
      onClose();
    } catch (error) {
      toast({ 
        title: 'Error', 
        description: (error as Error).message, 
        variant: 'destructive' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConditionTypeChange = (type: CouponConditionType) => {
    setFormData(prev => ({
      ...prev,
      condition: { type, minimumAmount: undefined, productIds: undefined }
    }));
  };

  const handleLimitTypeChange = (type: CouponLimitType) => {
    setFormData(prev => ({
      ...prev,
      limit: { 
        type, 
        startDate: undefined, 
        endDate: undefined, 
        maxUsage: undefined,
        currentUsage: undefined
      }
    }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto w-[95vw] sm:w-full">
        <DialogHeader>
          <DialogTitle className="font-headline text-primary">
            {couponToEdit ? 'Edit Coupon' : 'Create New Coupon'}
          </DialogTitle>
          <DialogDescription>
            Set up discount coupons with conditions and limits.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="code">Coupon Code*</Label>
              <Input
                id="code"
                value={formData.code}
                onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                placeholder="SAVE20"
                required
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Display Name*</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="20% Off Sale"
                required
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Save 20% on all products"
              disabled={isSubmitting}
            />
          </div>

          {/* Discount Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="type">Discount Type*</Label>
              <SimpleSelect
                value={formData.type}
                onValueChange={(value: string) => setFormData(prev => ({ ...prev, type: value as CouponType }))}
              >
                <SimpleSelectTrigger>
                  <SimpleSelectValue placeholder="Select discount type" />
                </SimpleSelectTrigger>
                <SimpleSelectContent>
                  <SimpleSelectItem value="percentage">Percentage Off</SimpleSelectItem>
                  <SimpleSelectItem value="fixed_amount">Fixed Amount Off</SimpleSelectItem>
                  <SimpleSelectItem value="free_delivery">Free Delivery</SimpleSelectItem>
                </SimpleSelectContent>
              </SimpleSelect>
            </div>
            {formData.type !== 'free_delivery' && (
              <div className="space-y-2">
                <Label htmlFor="value">
                  {formData.type === 'percentage' ? 'Percentage (%)' : 'Amount (PKR)'}*
                </Label>
                <Input
                  id="value"
                  type="number"
                  value={formData.value}
                  onChange={(e) => setFormData(prev => ({ ...prev, value: Number(e.target.value) }))}
                  min="0"
                  max={formData.type === 'percentage' ? 100 : undefined}
                  required
                  disabled={isSubmitting}
                />
              </div>
            )}
          </div>

          {/* Conditions */}
          <div className="space-y-4">
            <Label className="text-lg font-semibold">Conditions</Label>
            <div className="space-y-2">
              <Label htmlFor="conditionType">Condition Type</Label>
              <SimpleSelect
                value={formData.condition.type}
                onValueChange={(value: string) => handleConditionTypeChange(value as CouponConditionType)}
              >
                <SimpleSelectTrigger>
                  <SimpleSelectValue placeholder="Select condition" />
                </SimpleSelectTrigger>
                <SimpleSelectContent>
                  <SimpleSelectItem value="none">No Conditions</SimpleSelectItem>
                  <SimpleSelectItem value="minimum_amount">Minimum Order Amount</SimpleSelectItem>
                  <SimpleSelectItem value="specific_products">Specific Products</SimpleSelectItem>
                </SimpleSelectContent>
              </SimpleSelect>
            </div>

            {formData.condition.type === 'minimum_amount' && (
              <div className="space-y-2">
                <Label htmlFor="minimumAmount">Minimum Order Amount (PKR)</Label>
                <Input
                  id="minimumAmount"
                  type="number"
                  value={formData.condition.minimumAmount || ''}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    condition: { ...prev.condition, minimumAmount: Number(e.target.value) }
                  }))}
                  min="0"
                  disabled={isSubmitting}
                />
              </div>
            )}

            {formData.condition.type === 'specific_products' && (
              <div className="space-y-3">
                <Label>Select Products</Label>
                
                {/* Search input */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search products by name or ID..."
                    value={productSearchTerm}
                    onChange={(e) => setProductSearchTerm(e.target.value)}
                    className="pl-10"
                    disabled={isSubmitting || loadingProducts}
                  />
                </div>

                {/* Selected products count */}
                {formData.condition.productIds && formData.condition.productIds.length > 0 && (
                  <div className="text-sm text-muted-foreground">
                    {formData.condition.productIds.length} product(s) selected
                  </div>
                )}

                {/* Product selection list */}
                <div className="border rounded-md max-h-[300px] overflow-y-auto">
                  {loadingProducts ? (
                    <div className="p-4 text-center text-muted-foreground">
                      <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
                      Loading products...
                    </div>
                  ) : filteredProducts.length === 0 ? (
                    <div className="p-4 text-center text-muted-foreground">
                      No products found
                    </div>
                  ) : (
                    <div className="divide-y">
                      {filteredProducts.map((product) => {
                        const isSelected = formData.condition.productIds?.includes(product.id);
                        return (
                          <div
                            key={product.id}
                            className={`p-3 hover:bg-muted/50 cursor-pointer transition-colors ${
                              isSelected ? 'bg-muted' : ''
                            }`}
                            onClick={() => handleProductToggle(product.id)}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <div className="font-medium text-sm">{product.name}</div>
                                <div className="text-xs text-muted-foreground font-mono mt-1">
                                  ID: {product.id}
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">
                                  PKR {product.price.toLocaleString()}
                                </div>
                              </div>
                              <div className="ml-4">
                                {isSelected ? (
                                  <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center">
                                    <Check className="h-3 w-3 text-primary-foreground" />
                                  </div>
                                ) : (
                                  <div className="h-5 w-5 rounded-full border-2 border-muted-foreground" />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Manual ID entry fallback */}
                <div className="space-y-2 pt-2 border-t">
                  <Label htmlFor="productIdsManual" className="text-xs text-muted-foreground">
                    Or enter Product IDs manually (comma-separated)
                  </Label>
                  <Textarea
                    id="productIdsManual"
                    value={formData.condition.productIds?.join(', ') || ''}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      condition: { 
                        ...prev.condition, 
                        productIds: e.target.value.split(',').map(id => id.trim()).filter(Boolean)
                      }
                    }))}
                    placeholder="product-id-1, product-id-2, product-id-3"
                    disabled={isSubmitting}
                    className="text-xs"
                    rows={2}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Limits */}
          <div className="space-y-4">
            <Label className="text-lg font-semibold">Limits</Label>
            <div className="space-y-2">
              <Label htmlFor="limitType">Limit Type</Label>
              <SimpleSelect
                value={formData.limit.type}
                onValueChange={(value: string) => handleLimitTypeChange(value as CouponLimitType)}
              >
                <SimpleSelectTrigger>
                  <SimpleSelectValue placeholder="Select limit type" />
                </SimpleSelectTrigger>
                <SimpleSelectContent>
                  <SimpleSelectItem value="none">No Limits</SimpleSelectItem>
                  <SimpleSelectItem value="time">Time Limit</SimpleSelectItem>
                  <SimpleSelectItem value="usage">Usage Limit</SimpleSelectItem>
                  <SimpleSelectItem value="both">Both Time & Usage</SimpleSelectItem>
                </SimpleSelectContent>
              </SimpleSelect>
            </div>

            {(formData.limit.type === 'time' || formData.limit.type === 'both') && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input
                    id="startDate"
                    type="datetime-local"
                    value={formData.limit.startDate ? new Date(formData.limit.startDate).toISOString().slice(0, 16) : ''}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      limit: { ...prev.limit, startDate: e.target.value ? new Date(e.target.value).toISOString() : undefined }
                    }))}
                    disabled={isSubmitting}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endDate">End Date</Label>
                  <Input
                    id="endDate"
                    type="datetime-local"
                    value={formData.limit.endDate ? new Date(formData.limit.endDate).toISOString().slice(0, 16) : ''}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      limit: { ...prev.limit, endDate: e.target.value ? new Date(e.target.value).toISOString() : undefined }
                    }))}
                    disabled={isSubmitting}
                  />
                </div>
              </div>
            )}

            {(formData.limit.type === 'usage' || formData.limit.type === 'both') && (
              <div className="space-y-2">
                <Label htmlFor="maxUsage">Maximum Usage Count</Label>
                <Input
                  id="maxUsage"
                  type="number"
                  value={formData.limit.maxUsage || ''}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    limit: { ...prev.limit, maxUsage: Number(e.target.value) }
                  }))}
                  min="1"
                  disabled={isSubmitting}
                />
              </div>
            )}
          </div>

          {/* Active Status */}
          <div className="flex items-center space-x-2">
            <SimpleSwitch
              id="isActive"
              checked={formData.isActive}
              onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
              disabled={isSubmitting}
            />
            <Label htmlFor="isActive">Active</Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {couponToEdit ? 'Update Coupon' : 'Create Coupon'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type CouponSortOption = 'code-asc' | 'code-desc' | 'name-asc' | 'name-desc' | 'createdAt-desc' | 'createdAt-asc';
type CouponTypeFilter = 'all' | 'percentage' | 'fixed_amount' | 'free_delivery';
type CouponStatusFilter = 'all' | 'active' | 'inactive';

export function CouponManager() {
  const { toast } = useToast();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [couponToEdit, setCouponToEdit] = useState<Coupon | null>(null);
  const [couponToDelete, setCouponToDelete] = useState<Coupon | null>(null);
  
  // Search, filter, and sort state
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<CouponTypeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<CouponStatusFilter>('all');
  const [sortOption, setSortOption] = useState<CouponSortOption>('createdAt-desc');
  
  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkActioning, setIsBulkActioning] = useState(false);

  const loadCoupons = async () => {
    try {
      const fetchedCoupons = await getCoupons();
      setCoupons(fetchedCoupons);
    } catch (error) {
      toast({
        title: 'Error Loading Coupons',
        description: (error as Error).message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleEdit = (coupon: Coupon) => {
    setCouponToEdit(coupon);
    setIsDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!couponToDelete) return;

    try {
      await deleteCoupon(couponToDelete.id);
      toast({ title: 'Coupon Deleted', description: 'Coupon has been deleted successfully.' });
      loadCoupons();
    } catch (error) {
      toast({
        title: 'Error Deleting Coupon',
        description: (error as Error).message,
        variant: 'destructive'
      });
    } finally {
      setCouponToDelete(null);
    }
  };

  // Filter and sort coupons
  const filteredAndSortedCoupons = coupons
    .filter(coupon => {
      // Search filter
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const matchesSearch = 
          coupon.code.toLowerCase().includes(searchLower) ||
          coupon.name.toLowerCase().includes(searchLower) ||
          (coupon.description?.toLowerCase().includes(searchLower) ?? false);
        if (!matchesSearch) return false;
      }
      
      // Type filter
      if (typeFilter !== 'all' && coupon.type !== typeFilter) return false;
      
      // Status filter
      if (statusFilter === 'active' && !coupon.isActive) return false;
      if (statusFilter === 'inactive' && coupon.isActive) return false;
      
      return true;
    })
    .sort((a, b) => {
      switch (sortOption) {
        case 'code-asc':
          return a.code.localeCompare(b.code);
        case 'code-desc':
          return b.code.localeCompare(a.code);
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'createdAt-desc':
          const dateA = new Date(a.createdAt || 0).getTime();
          const dateB = new Date(b.createdAt || 0).getTime();
          return dateB - dateA;
        case 'createdAt-asc':
          const dateA2 = new Date(a.createdAt || 0).getTime();
          const dateB2 = new Date(b.createdAt || 0).getTime();
          return dateA2 - dateB2;
        default:
          return 0;
      }
    });

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(filteredAndSortedCoupons.map(c => c.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (couponId: string, checked: boolean) => {
    const newSelected = new Set(selectedIds);
    if (checked) {
      newSelected.add(couponId);
    } else {
      newSelected.delete(couponId);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    const confirmed = window.confirm(`Are you sure you want to delete ${count} coupon(s)? This action cannot be undone.`);
    if (!confirmed) return;

    setIsBulkActioning(true);
    try {
      for (const id of Array.from(selectedIds)) {
        await deleteCoupon(id);
      }
      setSelectedIds(new Set());
      toast({ title: 'Coupons Deleted', description: `${count} coupon(s) deleted successfully.` });
      loadCoupons();
    } catch (error) {
      toast({
        title: 'Error Deleting Coupons',
        description: (error as Error).message,
        variant: 'destructive'
      });
    } finally {
      setIsBulkActioning(false);
    }
  };

  const handleBulkUpdateStatus = async (isActive: boolean) => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    setIsBulkActioning(true);
    try {
      for (const id of Array.from(selectedIds)) {
        const coupon = coupons.find(c => c.id === id);
        if (coupon) {
          await updateCoupon(id, { isActive });
        }
      }
      setSelectedIds(new Set());
      toast({ title: 'Coupons Updated', description: `${count} coupon(s) ${isActive ? 'activated' : 'deactivated'} successfully.` });
      loadCoupons();
    } catch (error) {
      toast({
        title: 'Error Updating Coupons',
        description: (error as Error).message,
        variant: 'destructive'
      });
    } finally {
      setIsBulkActioning(false);
    }
  };

  const allSelected = filteredAndSortedCoupons.length > 0 && selectedIds.size === filteredAndSortedCoupons.length;
  const someSelected = selectedIds.size > 0 && selectedIds.size < filteredAndSortedCoupons.length;

  const getDiscountDisplay = (coupon: Coupon) => {
    switch (coupon.type) {
      case 'percentage':
        return `${coupon.value}% OFF`;
      case 'fixed_amount':
        return `PKR ${coupon.value} OFF`;
      case 'free_delivery':
        return 'FREE DELIVERY';
      default:
        return 'DISCOUNT';
    }
  };

  const getConditionDisplay = (coupon: Coupon) => {
    switch (coupon.condition.type) {
      case 'minimum_amount':
        return `Min. PKR ${coupon.condition.minimumAmount?.toLocaleString()}`;
      case 'specific_products':
        return `${coupon.condition.productIds?.length} specific products`;
      default:
        return 'No conditions';
    }
  };

  const getLimitDisplay = (coupon: Coupon) => {
    const parts: string[] = [];
    
    if (coupon.limit.type === 'time' || coupon.limit.type === 'both') {
      if (coupon.limit.endDate) {
        const endDate = new Date(coupon.limit.endDate);
        if (endDate > new Date()) {
          parts.push(`Until ${format(endDate, 'MMM dd')}`);
        } else {
          parts.push('Expired');
        }
      }
    }
    
    if (coupon.limit.type === 'usage' || coupon.limit.type === 'both') {
      if (coupon.limit.maxUsage) {
        const used = coupon.limit.currentUsage || 0;
        parts.push(`${used}/${coupon.limit.maxUsage} used`);
      }
    }
    
    return parts.length > 0 ? parts.join(' • ') : 'No limits';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[300px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle className="font-headline text-xl text-primary flex items-center gap-2">
              <Ticket className="h-5 w-5" />
              Coupon Management
            </CardTitle>
            <CardDescription>
              Create and manage discount coupons for your store.
            </CardDescription>
          </div>
          <Button onClick={() => {
            setCouponToEdit(null);
            setIsDialogOpen(true);
          }} className="w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Add Coupon
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Bulk Actions Toolbar */}
        {selectedIds.size > 0 && (
          <div className="flex items-center justify-between p-4 bg-primary/5 border rounded-md mb-6">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">
                {selectedIds.size} coupon{selectedIds.size !== 1 ? 's' : ''} selected
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedIds(new Set())}
                className="h-8"
              >
                <X className="h-4 w-4 mr-1" />
                Clear
              </Button>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkUpdateStatus(true)}
                disabled={isBulkActioning}
                className="h-8"
              >
                <Power className="h-4 w-4 mr-2" />
                Activate
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkUpdateStatus(false)}
                disabled={isBulkActioning}
                className="h-8"
              >
                <PowerOff className="h-4 w-4 mr-2" />
                Deactivate
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleBulkDelete}
                disabled={isBulkActioning}
                className="h-8"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            </div>
          </div>
        )}
        
        {/* Search, Filter, and Sort Controls */}
        {coupons.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by code, name, description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
              {searchTerm && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1 h-7 w-7"
                  onClick={() => setSearchTerm('')}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
            
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as CouponTypeFilter)}>
              <SelectTrigger className="w-full sm:w-[160px]">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="percentage">Percentage</SelectItem>
                <SelectItem value="fixed_amount">Fixed Amount</SelectItem>
                <SelectItem value="free_delivery">Free Delivery</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as CouponStatusFilter)}>
              <SelectTrigger className="w-full sm:w-[140px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={sortOption} onValueChange={(v) => setSortOption(v as CouponSortOption)}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt-desc">Newest First</SelectItem>
                <SelectItem value="createdAt-asc">Oldest First</SelectItem>
                <SelectItem value="code-asc">Code: A-Z</SelectItem>
                <SelectItem value="code-desc">Code: Z-A</SelectItem>
                <SelectItem value="name-asc">Name: A-Z</SelectItem>
                <SelectItem value="name-desc">Name: Z-A</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
        
        {coupons.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Ticket className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No coupons created yet. Create your first coupon to get started.</p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={allSelected}
                        onCheckedChange={(checked) => {
                          if (checked === 'indeterminate' || someSelected) {
                            handleSelectAll(true);
                          } else {
                            handleSelectAll(checked as boolean);
                          }
                        }}
                        ref={(el) => {
                          if (el) {
                            (el as any).indeterminate = someSelected;
                          }
                        }}
                      />
                    </TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Discount</TableHead>
                    <TableHead>Conditions</TableHead>
                    <TableHead>Limits</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAndSortedCoupons.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                        No coupons found matching your filters.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAndSortedCoupons.map((coupon) => {
                      const isSelected = selectedIds.has(coupon.id);
                      return (
                        <TableRow 
                          key={coupon.id}
                          className={cn(isSelected && 'bg-primary/5')}
                        >
                          <TableCell className="w-12">
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={(checked) => handleSelectOne(coupon.id, checked as boolean)}
                            />
                          </TableCell>
                          <TableCell className="font-mono font-semibold">{coupon.code}</TableCell>
                      <TableCell>{coupon.name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{getDiscountDisplay(coupon)}</Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {getConditionDisplay(coupon)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {getLimitDisplay(coupon)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={coupon.isActive ? "default" : "secondary"}>
                          {coupon.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => handleEdit(coupon)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => setCouponToDelete(coupon)}
                            className="text-destructive hover:text-destructive/80"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                    );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-4">
              {filteredAndSortedCoupons.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground rounded-md border">
                  <p>No coupons found matching your filters.</p>
                </div>
              ) : (
                filteredAndSortedCoupons.map((coupon) => {
                  const isSelected = selectedIds.has(coupon.id);
                  return (
                    <Card 
                      key={coupon.id}
                      className={cn(isSelected && 'ring-2 ring-primary')}
                    >
                      <CardContent className="pt-6">
                        <div className="space-y-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-2 flex-1">
                              <Checkbox
                                checked={isSelected}
                                onCheckedChange={(checked) => handleSelectOne(coupon.id, checked as boolean)}
                                className="mt-1"
                              />
                              <div className="flex-1">
                                <div className="font-mono font-semibold text-lg mb-1">{coupon.code}</div>
                                <div className="text-sm font-medium mb-2">{coupon.name}</div>
                                <Badge variant="secondary" className="mr-2">{getDiscountDisplay(coupon)}</Badge>
                                <Badge variant={coupon.isActive ? "default" : "secondary"}>
                                  {coupon.isActive ? 'Active' : 'Inactive'}
                                </Badge>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="ghost" size="sm" onClick={() => handleEdit(coupon)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => setCouponToDelete(coupon)}
                                className="text-destructive hover:text-destructive/80"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-2 text-sm">
                            <div>
                              <span className="text-muted-foreground">Conditions: </span>
                              <span>{getConditionDisplay(coupon)}</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Limits: </span>
                              <span>{getLimitDisplay(coupon)}</span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </>
        )}

        <CouponDialog
          isOpen={isDialogOpen}
          onClose={() => {
            setIsDialogOpen(false);
            setCouponToEdit(null);
          }}
          couponToEdit={couponToEdit}
          onSave={loadCoupons}
        />

        <AlertDialog open={!!couponToDelete} onOpenChange={(open) => !open && setCouponToDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete the coupon "{couponToDelete?.code}". This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                Delete Coupon
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}