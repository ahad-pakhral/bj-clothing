
'use client';

import type { Category } from '@/types';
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
import { Edit, Trash2, PlusCircle } from "lucide-react";
import { Skeleton } from '../ui/skeleton';
import { format } from 'date-fns';
import { PaginationControls } from '../shared/PaginationControls';

interface CategoryTableProps {
  categories: Category[];
  onAddCategory: () => void;
  onEditCategory: (category: Category) => void;
  onDeleteCategory: (category: Category) => void;
  isLoading?: boolean;
  pagination: { page: number, totalPages: number };
  onPageChange: (page: number) => void;
}

export function CategoryTable({ categories, onAddCategory, onEditCategory, onDeleteCategory, isLoading, pagination, onPageChange }: CategoryTableProps) {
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
                <TableHead>Name</TableHead>
                <TableHead className="hidden sm:table-cell">Status</TableHead>
                <TableHead className="hidden md:table-cell">Last Updated</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...Array(3)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-5 w-3/4" /></TableCell>
                  <TableCell className="hidden sm:table-cell"><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-24" /></TableCell>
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

  const tableRows = categories.length > 0 ? (
    categories.map((category) => (
      <TableRow key={category.id}>
        <TableCell className="font-medium">
            {category.name}
            <div className="sm:hidden text-xs text-muted-foreground mt-1">
                <Badge variant={category.status === 'published' ? 'default' : 'secondary'} className="mr-2">
                    {category.status === 'published' ? 'Published' : 'Draft'}
                </Badge>
                {category.updatedAt ? format(new Date(category.updatedAt), "dd MMM, yyyy") : '-'}
            </div>
        </TableCell>
        <TableCell className="hidden sm:table-cell">
          <Badge variant={category.status === 'published' ? 'default' : 'secondary'}>
            {category.status === 'published' ? 'Published' : 'Draft'}
          </Badge>
        </TableCell>
        <TableCell className="hidden md:table-cell">{category.updatedAt ? format(new Date(category.updatedAt), "dd MMM, yyyy") : '-'}</TableCell>
        <TableCell className="text-center">
          <Button variant="ghost" size="icon" onClick={() => onEditCategory(category)} className="hover:text-primary">
            <Edit className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDeleteCategory(category)} className="hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </Button>
        </TableCell>
      </TableRow>
    ))
  ) : (
    <TableRow>
      <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
        No categories found. Start by adding a new category.
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-semibold font-headline text-primary">Manage Categories</h2>
        <Button onClick={onAddCategory} className="bg-primary hover:bg-primary/90 w-full sm:w-auto">
          <PlusCircle className="mr-2 h-5 w-5" /> Add New Category
        </Button>
      </div>
      <div className="rounded-md border shadow-sm bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="hidden sm:table-cell">Status</TableHead>
              <TableHead className="hidden md:table-cell">Last Updated</TableHead>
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
