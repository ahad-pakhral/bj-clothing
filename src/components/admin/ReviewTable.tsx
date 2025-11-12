
'use client';

import type { Review } from '@/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Star, Trash2, Search, X } from "lucide-react";
import { Skeleton } from '../ui/skeleton';
import { format } from 'date-fns';
import { StarRating } from '../reviews/StarRating';
import Link from 'next/link';
import { PaginationControls } from '../shared/PaginationControls';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Checkbox } from "@/components/ui/checkbox";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type ReviewSortOption = 'date-desc' | 'date-asc' | 'rating-desc' | 'rating-asc';
type ReviewRatingFilter = 'all' | '5' | '4' | '3' | '2' | '1';

interface ReviewTableProps {
  reviews?: Review[];
  onDeleteReview: (review: Review) => void;
  onBulkDelete?: (reviewIds: string[]) => Promise<void>;
  isLoading?: boolean;
  pagination: { page: number, totalPages: number };
  onPageChange: (page: number) => void;
  searchTerm?: string;
  onSearchTermChange?: (term: string) => void;
  ratingFilter?: ReviewRatingFilter;
  onRatingFilterChange?: (rating: ReviewRatingFilter) => void;
  sortOption?: ReviewSortOption;
  onSortChange?: (sort: ReviewSortOption) => void;
}

const sortOptions: { value: ReviewSortOption, label: string }[] = [
  { value: 'date-desc', label: 'Newest First' },
  { value: 'date-asc', label: 'Oldest First' },
  { value: 'rating-desc', label: 'Rating: High to Low' },
  { value: 'rating-asc', label: 'Rating: Low to High' },
];

export function ReviewTable({ 
  reviews = [], 
  onDeleteReview,
  onBulkDelete,
  isLoading, 
  pagination, 
  onPageChange,
  searchTerm = '',
  onSearchTermChange,
  ratingFilter = 'all',
  onRatingFilterChange,
  sortOption = 'date-desc',
  onSortChange,
}: ReviewTableProps) {
  const { toast } = useToast();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkActioning, setIsBulkActioning] = useState(false);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(reviews.map(r => r.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (reviewId: string, checked: boolean) => {
    const newSelected = new Set(selectedIds);
    if (checked) {
      newSelected.add(reviewId);
    } else {
      newSelected.delete(reviewId);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkDelete = async () => {
    if (!onBulkDelete || selectedIds.size === 0) return;
    const count = selectedIds.size;
    const confirmed = window.confirm(`Are you sure you want to delete ${count} review(s)? This action cannot be undone.`);
    if (!confirmed) return;

    setIsBulkActioning(true);
    try {
      await onBulkDelete(Array.from(selectedIds));
      setSelectedIds(new Set());
      toast({
        title: "Deleted!",
        description: `${count} review(s) deleted successfully`,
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

  const allSelected = reviews.length > 0 && selectedIds.size === reviews.length;
  const someSelected = selectedIds.size > 0 && selectedIds.size < reviews.length;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold font-headline text-primary">Manage Reviews</h2>
        {/* Desktop Table Skeleton */}
        <div className="hidden md:block rounded-md border">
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
                <TableHead>User</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Review</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell className="text-center"><Skeleton className="h-8 w-8 mx-auto" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {/* Mobile Card Skeleton */}
        <div className="md:hidden space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-md border p-4 space-y-3">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const tableRows = reviews.length > 0 ? (
    reviews.map((review) => {
      const isSelected = selectedIds.has(review.id);
      return (
        <TableRow 
          key={review.id}
          className={cn(isSelected && 'bg-primary/5')}
        >
          <TableCell className="w-12">
            <Checkbox
              checked={isSelected}
              onCheckedChange={(checked) => handleSelectOne(review.id, checked as boolean)}
            />
          </TableCell>
          <TableCell className="font-medium">{review.displayName}</TableCell>
        <TableCell>
          <div className="flex items-center">
            <StarRating rating={review.rating} onRatingChange={() => {}} readOnly />
            <span className="ml-2 text-xs text-muted-foreground">({review.rating})</span>
          </div>
        </TableCell>
        <TableCell>
            <Button variant="link" asChild className="p-0 h-auto">
                <Link href={`/products/${review.productId}`} target="_blank">{review.productId.substring(0, 10)}...</Link>
            </Button>
        </TableCell>
        <TableCell className="text-sm text-muted-foreground truncate max-w-xs">{review.text}</TableCell>
        <TableCell>{format(new Date(review.createdAt), "dd MMM, yyyy")}</TableCell>
        <TableCell className="text-center">
          <Button variant="ghost" size="icon" onClick={() => onDeleteReview(review)} className="hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </Button>
        </TableCell>
      </TableRow>
      );
    })
  ) : (
    <TableRow>
      <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
        No reviews found.
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-4">
       <h2 className="text-2xl font-semibold font-headline text-primary">Manage Reviews</h2>
       
       {/* Bulk Actions Toolbar */}
       {selectedIds.size > 0 && onBulkDelete && (
         <div className="flex items-center justify-between p-4 bg-primary/5 border rounded-md">
           <div className="flex items-center gap-2">
             <span className="text-sm font-medium">
               {selectedIds.size} review{selectedIds.size !== 1 ? 's' : ''} selected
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
       )}
       
       {/* Search, Filter, and Sort Controls */}
       <div className="flex flex-col sm:flex-row gap-3">
         {onSearchTermChange && (
           <div className="relative flex-1">
             <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
             <Input
               type="search"
               placeholder="Search by user name, product ID, review text..."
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
         
         {onRatingFilterChange && (
           <Select value={ratingFilter} onValueChange={(v) => onRatingFilterChange(v as ReviewRatingFilter)}>
             <SelectTrigger className="w-full sm:w-[150px]">
               <SelectValue placeholder="Rating" />
             </SelectTrigger>
             <SelectContent>
               <SelectItem value="all">All Ratings</SelectItem>
               <SelectItem value="5">5 Stars</SelectItem>
               <SelectItem value="4">4 Stars</SelectItem>
               <SelectItem value="3">3 Stars</SelectItem>
               <SelectItem value="2">2 Stars</SelectItem>
               <SelectItem value="1">1 Star</SelectItem>
             </SelectContent>
           </Select>
         )}
         
         {onSortChange && (
           <Select value={sortOption} onValueChange={(v) => onSortChange(v as ReviewSortOption)}>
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
         )}
       </div>
      
      {/* Desktop Table View */}
      <div className="hidden md:block rounded-md border shadow-sm bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Rating</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Review</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>{tableRows}</TableBody>
        </Table>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-4">
        {reviews.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground rounded-md border">
            <p>No reviews found.</p>
          </div>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="rounded-md border shadow-sm bg-card p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="font-medium mb-1">{review.displayName}</div>
                  <div className="flex items-center mb-2">
                    <StarRating rating={review.rating} onRatingChange={() => {}} readOnly />
                    <span className="ml-2 text-xs text-muted-foreground">({review.rating})</span>
                  </div>
                  <div className="text-sm text-muted-foreground mb-2">
                    {format(new Date(review.createdAt), "dd MMM, yyyy")}
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => onDeleteReview(review)} className="hover:text-destructive flex-shrink-0">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="text-sm text-muted-foreground mb-2">{review.text}</div>
              <div>
                <Button variant="link" asChild className="p-0 h-auto text-xs">
                  <Link href={`/products/${review.productId}`} target="_blank">
                    View Product: {review.productId.substring(0, 10)}...
                  </Link>
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      <PaginationControls
        currentPage={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={onPageChange}
      />
    </div>
  );
}
