

'use client';

import type { Product, ProductSortOption } from '@/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2, PlusCircle, ArrowDownUp, Copy, Check, Search, X, MoreVertical } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"; 
import Image from "next/image";
import { Skeleton } from '../ui/skeleton';
import { cn } from '@/lib/utils';
import { PaginationControls } from '../shared/PaginationControls';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

interface ProductTableProps {
  products: Product[];
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
  onBulkDelete?: (productIds: string[]) => Promise<void>;
  onBulkUpdateStatus?: (productIds: string[], status: 'published' | 'draft') => Promise<void>;
  isLoading?: boolean;
  pagination: { page: number, totalPages: number };
  onPageChange: (page: number) => void;
  onSortChange: (sort: ProductSortOption) => void;
  currentSort: ProductSortOption;
  searchTerm?: string;
  onSearchTermChange?: (term: string) => void;
  statusFilter?: 'all' | 'published' | 'draft';
  onStatusFilterChange?: (status: 'all' | 'published' | 'draft') => void;
}

const sortOptions: { value: ProductSortOption, label: string }[] = [
  { value: 'createdAt-desc', label: 'Newest First' },
  { value: 'createdAt-asc', label: 'Oldest First' },
  { value: 'name-asc', label: 'Name: A-Z' },
  { value: 'name-desc', label: 'Name: Z-A' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
];

export function ProductTable({ 
  products, 
  onAddProduct, 
  onEditProduct, 
  onDeleteProduct,
  onBulkDelete,
  onBulkUpdateStatus,
  isLoading, 
  pagination, 
  onPageChange, 
  onSortChange, 
  currentSort,
  searchTerm = '',
  onSearchTermChange,
  statusFilter = 'all',
  onStatusFilterChange,
}: ProductTableProps) {
  const { toast } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkActioning, setIsBulkActioning] = useState(false);

  const handleCopyId = async (productId: string) => {
    try {
      await navigator.clipboard.writeText(productId);
      setCopiedId(productId);
      toast({
        title: "Copied!",
        description: "Product ID copied to clipboard",
      });
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Could not copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(products.map(p => p.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (productId: string, checked: boolean) => {
    const newSelected = new Set(selectedIds);
    if (checked) {
      newSelected.add(productId);
    } else {
      newSelected.delete(productId);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkDelete = async () => {
    if (!onBulkDelete || selectedIds.size === 0) return;
    
    const count = selectedIds.size;
    const confirmed = window.confirm(`Are you sure you want to delete ${count} product(s)? This action cannot be undone.`);
    if (!confirmed) return;

    setIsBulkActioning(true);
    try {
      await onBulkDelete(Array.from(selectedIds));
      setSelectedIds(new Set());
      toast({
        title: "Deleted!",
        description: `${count} product(s) deleted successfully`,
      });
    } catch (error) {
      toast({
        title: "Delete Failed",
        description: (error as Error).message,
        variant: "destructive",
      });
    } finally {
      setIsBulkActioning(false);
    }
  };

  const handleBulkUpdateStatus = async (status: 'published' | 'draft') => {
    if (!onBulkUpdateStatus || selectedIds.size === 0) return;

    const count = selectedIds.size;
    setIsBulkActioning(true);
    try {
      await onBulkUpdateStatus(Array.from(selectedIds), status);
      setSelectedIds(new Set());
      toast({
        title: "Updated!",
        description: `${count} product(s) ${status === 'published' ? 'published' : 'moved to draft'} successfully`,
      });
    } catch (error) {
      toast({
        title: "Update Failed",
        description: (error as Error).message,
        variant: "destructive",
      });
    } finally {
      setIsBulkActioning(false);
    }
  };

  const allSelected = products.length > 0 && selectedIds.size === products.length;
  const someSelected = selectedIds.size > 0 && selectedIds.size < products.length;

  const handleSortClick = (field: 'name' | 'price') => {
    let newSort: ProductSortOption;
    const [currentField, currentOrder] = currentSort.split('-');
    
    if (currentField === field) {
        newSort = `${field}-${currentOrder === 'asc' ? 'desc' : 'asc'}`;
    } else {
        newSort = `${field}-asc`;
    }
    onSortChange(newSort as ProductSortOption);
  };
  
  const renderSortIcon = (field: 'name' | 'price') => {
    const [currentField, currentOrder] = currentSort.split('-');
    if (currentField !== field) {
      return <ArrowDownUp className="h-3 w-3 ml-2 text-muted-foreground" />;
    }
    if (currentOrder === 'desc') {
      return <ArrowDownUp className="h-3 w-3 ml-2" />; // Or a specific down arrow
    }
    return <ArrowDownUp className="h-3 w-3 ml-2" />; // Or a specific up arrow
  };


  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[60px] sm:w-[80px]">Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="hidden lg:table-cell">Product ID</TableHead>
                <TableHead className="hidden md:table-cell">Status</TableHead>
                <TableHead className="hidden sm:table-cell text-right">Price</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-[50px] w-[50px] rounded" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-3/4" /></TableCell>
                  <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                  <TableCell className="hidden sm:table-cell text-right"><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                  <TableCell className="text-center space-x-1">
                    <Skeleton className="h-8 w-8 inline-block" />
                    <Skeleton className="h-8 w-8 inline-block" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  const tableRows = products.length > 0 ? (
    products.map((product) => {
      const isSelected = selectedIds.has(product.id);
      return (
        <TableRow 
          key={product.id}
          className={cn(
            product.status !== 'published' && 'bg-muted/30 hover:bg-muted/50',
            isSelected && 'bg-primary/5'
          )}
        >
          <TableCell className="w-12">
            <Checkbox
              checked={isSelected}
              onCheckedChange={(checked) => handleSelectOne(product.id, checked as boolean)}
            />
          </TableCell>
          <TableCell>
          <Image
            src={product.image || "https://placehold.co/50x50.png"}
            alt={product.name}
            width={50}
            height={50}
            className="rounded object-cover aspect-square"
          />
        </TableCell>
        <TableCell className="font-medium">
            {product.name}
            <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
              <span className="font-mono">ID: {product.id}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 p-0 hover:bg-muted"
                onClick={() => handleCopyId(product.id)}
                title="Copy Product ID"
              >
                {copiedId === product.id ? (
                  <Check className="h-3 w-3 text-green-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </Button>
            </div>
            <div className="sm:hidden text-xs text-muted-foreground mt-1">
                PKR {product.price.toLocaleString()}
            </div>
             <div className="md:hidden text-xs text-muted-foreground mt-1">
                <Badge variant={product.status === 'published' ? 'default' : 'secondary'}>
                    {product.status === 'published' ? 'Published' : 'Draft'}
                </Badge>
            </div>
        </TableCell>
        <TableCell className="hidden lg:table-cell">
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="text-muted-foreground">{product.id}</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 p-0 hover:bg-muted"
              onClick={() => handleCopyId(product.id)}
              title="Copy Product ID"
            >
              {copiedId === product.id ? (
                <Check className="h-3 w-3 text-green-600" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </Button>
          </div>
        </TableCell>
        <TableCell className="hidden md:table-cell">
          <Badge variant={product.status === 'published' ? 'default' : 'secondary'}>
            {product.status === 'published' ? 'Published' : 'Draft'}
          </Badge>
        </TableCell>
        <TableCell className="hidden sm:table-cell text-right">PKR {product.price.toLocaleString()}      </TableCell>
        <TableCell className="text-center">
          <Button variant="ghost" size="icon" onClick={() => onEditProduct(product)} className="hover:text-primary">
            <Edit className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDeleteProduct(product)} className="hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </Button>
        </TableCell>
      </TableRow>
      );
    })
  ) : (
    <TableRow>
      <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
        No products found. Start by adding a new product.
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-semibold font-headline text-primary">Manage Products</h2>
        <Button onClick={onAddProduct} className="bg-primary hover:bg-primary/90 w-full sm:w-auto">
          <PlusCircle className="mr-2 h-5 w-5" /> Add New Product
        </Button>
      </div>
      
      {/* Bulk Actions Toolbar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center justify-between p-4 bg-primary/5 border rounded-md">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">
              {selectedIds.size} product{selectedIds.size !== 1 ? 's' : ''} selected
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedIds(new Set())}
              className="h-8"
            >
              Clear
            </Button>
          </div>
          <div className="flex items-center gap-2">
            {onBulkUpdateStatus && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkUpdateStatus('published')}
                  disabled={isBulkActioning}
                  className="h-8"
                >
                  Publish
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkUpdateStatus('draft')}
                  disabled={isBulkActioning}
                  className="h-8"
                >
                  Move to Draft
                </Button>
              </>
            )}
            {onBulkDelete && (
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
            )}
          </div>
        </div>
      )}
      
      {/* Search, Filter, and Sort Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        {onSearchTermChange && (
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by name, ID, description..."
              value={searchTerm}
              onChange={(e) => onSearchTermChange(e.target.value)}
              className="pl-8"
            />
            {searchTerm && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1 h-7 w-7"
                onClick={() => onSearchTermChange('')}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
        
        {onStatusFilterChange && (
          <Select value={statusFilter} onValueChange={(v) => onStatusFilterChange(v as 'all' | 'published' | 'draft')}>
            <SelectTrigger className="w-full sm:w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
            </SelectContent>
          </Select>
        )}
        
        <Select value={currentSort} onValueChange={(v) => onSortChange(v as ProductSortOption)}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map(opt => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="rounded-md border shadow-sm bg-card">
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
              <TableHead className="w-[60px] sm:w-[80px]">Image</TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSortClick('name')}>
                <div className="flex items-center">Name {renderSortIcon('name')}</div>
              </TableHead>
              <TableHead className="hidden lg:table-cell">Product ID</TableHead>
              <TableHead className="hidden md:table-cell">Status</TableHead>
              <TableHead className="hidden sm:table-cell text-right cursor-pointer hover:bg-muted/50" onClick={() => handleSortClick('price')}>
                 <div className="flex items-center justify-end">Base Price {renderSortIcon('price')}</div>
              </TableHead>
              <TableHead className="text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>{tableRows}</TableBody>
        </Table>
      </div>
       <PaginationControls
        currentPage={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={onPageChange}
      />
    </div>
  );
}
