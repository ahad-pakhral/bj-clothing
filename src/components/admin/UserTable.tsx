
'use client';

import type { UserData } from '@/types';
import { useAuth } from '@/context/AuthContext';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from '../ui/skeleton';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { PaginationControls } from '../shared/PaginationControls';

interface UserTableProps {
  users: UserData[];
  onUpdateRole: (userId: string, role: 'user' | 'admin' | 'super_admin') => Promise<void>;
  isLoading?: boolean;
  pagination: { page: number, totalPages: number };
  onPageChange: (page: number) => void;
}

export function UserTable({ users, onUpdateRole, isLoading, pagination, onPageChange }: UserTableProps) {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  const handleRoleChange = async (userId: string, newRole: 'user' | 'admin' | 'super_admin') => {
    if (userId === currentUser?.uid) {
      toast({ title: "Action Forbidden", description: "You cannot change your own role.", variant: "destructive" });
      return;
    }
    
    // Find the user being updated
    const userToUpdate = users.find(u => u.id === userId);
    
    // Protection: Only super_admin can change super_admin role
    if (userToUpdate?.role === 'super_admin' && newRole !== 'super_admin') {
      toast({ 
        title: "Action Forbidden", 
        description: "Cannot change super_admin role. Only super_admin can modify super_admin accounts.", 
        variant: "destructive" 
      });
      return;
    }
    
    // Protection: Only super_admin can assign super_admin role
    if (newRole === 'super_admin' && currentUser?.role !== 'super_admin') {
      toast({ 
        title: "Action Forbidden", 
        description: "Only super_admin can assign super_admin role.", 
        variant: "destructive" 
      });
      return;
    }
    
    setUpdatingUserId(userId);
    try {
      await onUpdateRole(userId, newRole);
      toast({ title: "Role Updated", description: "User's role has been successfully changed." });
    } catch (error) {
      toast({ title: "Error", description: `Failed to update role: ${(error as Error).message}`, variant: "destructive" });
    } finally {
      setUpdatingUserId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold font-headline text-primary">Manage Users</h2>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="hidden md:table-cell">Joined On</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-1">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  const tableRows = users.length > 0 ? (
    users.map((user) => (
      <TableRow key={user.id}>
        <TableCell>
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src={`https://avatar.vercel.sh/${user.email}.png`} alt={user.displayName || user.email || 'User'} />
              <AvatarFallback>
                {user.displayName ? user.displayName.charAt(0).toUpperCase() : user.email?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{user.displayName || 'N/A'}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
                 <div className="md:hidden text-xs text-muted-foreground mt-1">
                    Joined: {user.createdAt ? format(new Date(user.createdAt), "dd MMM, yyyy") : '-'}
                </div>
            </div>
          </div>
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-2">
            {updatingUserId === user.id ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Select
                value={user.role}
                onValueChange={(newRole: 'user' | 'admin' | 'super_admin') => handleRoleChange(user.id, newRole)}
                disabled={
                  user.id === currentUser?.uid || 
                  updatingUserId === user.id ||
                  (user.role === 'super_admin' && currentUser?.role !== 'super_admin')
                }
              >
                <SelectTrigger className="w-[140px] bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  {currentUser?.role === 'super_admin' && (
                    <SelectItem value="super_admin">Super Admin</SelectItem>
                  )}
                </SelectContent>
              </Select>
            )}
            {user.role === 'super_admin' && (
              <Badge variant="default" className="bg-purple-600">Super Admin</Badge>
            )}
            {user.id === currentUser?.uid && <Badge variant="secondary">You</Badge>}
          </div>
        </TableCell>
        <TableCell className="hidden md:table-cell">{user.createdAt ? format(new Date(user.createdAt), "dd MMM, yyyy") : '-'}</TableCell>
      </TableRow>
    ))
  ) : (
    <TableRow>
      <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
        No users found.
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold font-headline text-primary">Manage Users</h2>
      <div className="rounded-md border shadow-sm bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="hidden md:table-cell">Joined On</TableHead>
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
