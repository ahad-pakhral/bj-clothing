'use client';

import type { Order, OrderStatus, OrderSortOption } from '@/types';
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
import { Eye, Search, X } from "lucide-react";
import { format } from 'date-fns';
import { Skeleton } from '../ui/skeleton';
import { cn } from '@/lib/utils';
import { PaginationControls } from '../shared/PaginationControls';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';
import { Input } from '../ui/input';
import { Checkbox } from "@/components/ui/checkbox";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface OrderTableProps {
  orders: Order[];
  onViewOrder: (order: Order) => void;
  onBulkUpdateStatus?: (orderIds: string[], status: OrderStatus) => Promise<void>;
  isLoading?: boolean;
  pagination: { page: number, totalPages: number };
  onPageChange: (page: number) => void;
  onSortChange: (sort: OrderSortOption) => void;
  currentSort: OrderSortOption;
  searchTerm: string;
  onSearchTermChange: (term: string) => void;
  statusFilter?: OrderStatus | 'all';
  onStatusFilterChange?: (status: OrderStatus | 'all') => void;
}

const sortOptions: { value: OrderSortOption, label: string }[] = [
    { value: 'date-desc', label: 'Newest First' },
    { value: 'date-asc', label: 'Oldest First' },
    { value: 'total-desc', label: 'Total: High to Low' },
    { value: 'total-asc', label: 'Total: Low to High' },
];

export function OrderTable({ 
  orders, 
  onViewOrder,
  onBulkUpdateStatus,
  isLoading, 
  pagination, 
  onPageChange, 
  onSortChange, 
  currentSort, 
  searchTerm, 
  onSearchTermChange,
  statusFilter = 'all',
  onStatusFilterChange,
}: OrderTableProps) {
  const { toast } = useToast();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkActioning, setIsBulkActioning] = useState(false);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(orders.map(o => o.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (orderId: string, checked: boolean) => {
    const newSelected = new Set(selectedIds);
    if (checked) {
      newSelected.add(orderId);
    } else {
      newSelected.delete(orderId);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkUpdateStatus = async (status: OrderStatus) => {
    if (!onBulkUpdateStatus || selectedIds.size === 0) return;
    const count = selectedIds.size;
    setIsBulkActioning(true);
    try {
      await onBulkUpdateStatus(Array.from(selectedIds), status);
      setSelectedIds(new Set());
      toast({
        title: "Updated!",
        description: `${count} order(s) updated to ${status} successfully`,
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

  const allSelected = orders.length > 0 && selectedIds.size === orders.length;
  const someSelected = selectedIds.size > 0 && selectedIds.size < orders.length;
  
  const getStatusClasses = (status: OrderStatus): string => {
    switch (status) {
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Processing':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Handed to Courier':
        return 'bg-cyan-100 text-cyan-800 border-cyan-200';
      case 'Delivered':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'Cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };


  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12"></TableHead>
                <TableHead>Order ID</TableHead>
                <TableHead className="hidden sm:table-cell">Customer</TableHead>
                <TableHead className="hidden md:table-cell">Date</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                  <TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-32" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                  <TableCell className="text-center"><Skeleton className="h-8 w-8 mx-auto" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  const tableRows = orders.length > 0 ? (
    orders.map((order) => {
      const isSelected = selectedIds.has(order.id);
      return (
        <TableRow 
          key={order.id}
          className={cn(isSelected && 'bg-primary/5')}
        >
          <TableCell className="w-12">
            <Checkbox
              checked={isSelected}
              onCheckedChange={(checked) => handleSelectOne(order.id, checked as boolean)}
            />
          </TableCell>
          <TableCell className="font-medium">
            {order.id.substring(0, 8)}...
            <div className="sm:hidden text-xs text-muted-foreground mt-1">
                <p>{order.customerName}</p>
                <p>{format(new Date(order.date), "dd MMM, yyyy")}</p>
                 <Badge variant="outline" className={cn("text-xs mt-1", getStatusClasses(order.status))}>
                    {order.status}
                </Badge>
            </div>
        </TableCell>
        <TableCell className="hidden sm:table-cell">{order.customerName}</TableCell>
        <TableCell className="hidden md:table-cell">{format(new Date(order.date), "dd MMM, yyyy")}</TableCell>
        <TableCell className="text-right">PKR {order.totalAmount.toLocaleString()}</TableCell>
        <TableCell className="text-center hidden sm:table-cell">
          <Badge variant="outline" className={cn("text-xs", getStatusClasses(order.status))}>
            {order.status}
          </Badge>
        </TableCell>
        <TableCell className="text-center">
          <Button variant="ghost" size="icon" onClick={() => onViewOrder(order)} className="hover:text-primary">
            <Eye className="h-4 w-4" />
          </Button>
        </TableCell>
      </TableRow>
      );
    })
  ) : (
    <TableRow>
      <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
        No orders found.
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h2 className="text-2xl font-semibold font-headline text-primary">Manage Orders</h2>
        </div>
        
        {/* Bulk Actions Toolbar */}
        {selectedIds.size > 0 && onBulkUpdateStatus && (
          <div className="flex items-center justify-between p-4 bg-primary/5 border rounded-md">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">
                {selectedIds.size} order{selectedIds.size !== 1 ? 's' : ''} selected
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
              <Select onValueChange={(v) => handleBulkUpdateStatus(v as OrderStatus)}>
                <SelectTrigger className="w-[180px] h-8">
                  <SelectValue placeholder="Update Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pending">Mark as Pending</SelectItem>
                  <SelectItem value="Processing">Mark as Processing</SelectItem>
                  <SelectItem value="Handed to Courier">Mark as Handed to Courier</SelectItem>
                  <SelectItem value="Delivered">Mark as Delivered</SelectItem>
                  <SelectItem value="Cancelled">Mark as Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
        
        <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                    type="search"
                    placeholder="Search by ID, name, email..."
                    value={searchTerm}
                    onChange={(e) => onSearchTermChange(e.target.value)}
                    className="pl-8"
                />
            </div>
            {onStatusFilterChange && (
                <Select value={statusFilter} onValueChange={(v) => onStatusFilterChange(v as OrderStatus | 'all')}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="Pending">Pending</SelectItem>
                        <SelectItem value="Processing">Processing</SelectItem>
                        <SelectItem value="Handed to Courier">Handed to Courier</SelectItem>
                        <SelectItem value="Delivered">Delivered</SelectItem>
                        <SelectItem value="Cancelled">Cancelled</SelectItem>
                    </SelectContent>
                </Select>
            )}
            <Select value={currentSort} onValueChange={(v) => onSortChange(v as OrderSortOption)}>
                <SelectTrigger className="w-full sm:w-[180px]">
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
              <TableHead>Order</TableHead>
              <TableHead className="hidden sm:table-cell">Customer</TableHead>
              <TableHead className="hidden md:table-cell">Date</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-center hidden sm:table-cell">Status</TableHead>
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
