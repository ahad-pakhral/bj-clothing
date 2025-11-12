
'use client';

import type { Drop } from '@/types';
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
import { Edit, Trash2, PlusCircle, Star, XCircle } from "lucide-react";
import { Skeleton } from '../ui/skeleton';
import { format } from 'date-fns';
import { PaginationControls } from '../shared/PaginationControls';

interface DropTableProps {
  drops: Drop[];
  onAddDrop: () => void;
  onEditDrop: (drop: Drop) => void;
  onDeleteDrop: (drop: Drop) => void;
  isLoading?: boolean;
  pagination: { page: number, totalPages: number };
  onPageChange: (page: number) => void;
}

export function DropTable({ drops, onAddDrop, onEditDrop, onDeleteDrop, isLoading, pagination, onPageChange }: DropTableProps) {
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
                <TableHead className="hidden md:table-cell text-center">Featured</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...Array(3)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-5 w-3/4" /></TableCell>
                  <TableCell className="hidden sm:table-cell"><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                  <TableCell className="hidden md:table-cell text-center"><Skeleton className="h-6 w-16 mx-auto rounded-full" /></TableCell>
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

  const tableRows = drops.length > 0 ? (
    drops.map((drop) => (
      <TableRow key={drop.id}>
        <TableCell className="font-medium">
            {drop.name}
            <div className="sm:hidden text-xs text-muted-foreground mt-1 flex flex-wrap gap-2">
                 <Badge variant={drop.status === 'published' ? 'default' : 'secondary'}>
                    {drop.status === 'published' ? 'Published' : 'Draft'}
                </Badge>
                {drop.isFeatured ? (
                    <Badge variant="default"><Star className="mr-1 h-3 w-3" /> Featured</Badge>
                ) : (
                    <Badge variant="secondary"><XCircle className="mr-1 h-3 w-3" /> Not Featured</Badge>
                )}
            </div>
        </TableCell>
        <TableCell className="hidden sm:table-cell">
           <Badge variant={drop.status === 'published' ? 'default' : 'secondary'}>
            {drop.status === 'published' ? 'Published' : 'Draft'}
          </Badge>
        </TableCell>
        <TableCell className="hidden md:table-cell text-center">
          {drop.isFeatured ? (
            <Badge variant="default" className="bg-green-500 hover:bg-green-600"><Star className="mr-1 h-3 w-3" /> Yes</Badge>
          ) : (
            <Badge variant="secondary"><XCircle className="mr-1 h-3 w-3" /> No</Badge>
          )}
        </TableCell>
        <TableCell className="text-center">
          <Button variant="ghost" size="icon" onClick={() => onEditDrop(drop)} className="hover:text-primary">
            <Edit className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDeleteDrop(drop)} className="hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </Button>
        </TableCell>
      </TableRow>
    ))
  ) : (
    <TableRow>
      <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
        No drops found. Start by adding a new one.
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-semibold font-headline text-primary">Manage Drops</h2>
        <Button onClick={onAddDrop} className="bg-primary hover:bg-primary/90 w-full sm:w-auto">
          <PlusCircle className="mr-2 h-5 w-5" /> Add New Drop
        </Button>
      </div>
      <div className="rounded-md border shadow-sm bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="hidden sm:table-cell">Status</TableHead>
              <TableHead className="hidden md:table-cell text-center">Featured</TableHead>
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
