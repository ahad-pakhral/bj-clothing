
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { User, Mail, Shield, Edit3 } from 'lucide-react';
import { EditProfileDialog } from '@/components/profile/EditProfileDialog';

export default function ProfilePage() {
  const { currentUser, loading, logOut } = useAuth();
  const router = useRouter();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  useEffect(() => {
    if (!loading && !currentUser) {
      router.push('/login?redirect=/profile'); // Redirect to login if not authenticated
    }
  }, [currentUser, loading, router]);

  const handleLogout = async () => {
    try {
      await logOut();
      router.push('/');
    } catch (error) {
      console.error("Logout failed on profile page", error);
    }
  };

  if (loading || !currentUser) {
    return (
      <PageWrapper>
        <div className="container py-6 md:py-12 text-center">
           <Card className="max-w-lg mx-auto">
            <CardHeader>
              <CardTitle className="font-headline">Loading Profile...</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-20 w-20 rounded-full mx-auto" />
              <Skeleton className="h-8 w-3/4 mx-auto" />
              <Skeleton className="h-6 w-1/2 mx-auto" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="container py-6 md:py-12">
        <Card className="max-w-2xl mx-auto shadow-2xl border-primary/20">
          <CardHeader className="text-center">
            <Avatar className="w-24 h-24 mx-auto mb-4 border-4 border-primary shadow-md">
              <AvatarImage src={`https://avatar.vercel.sh/${currentUser.email}.png`} alt={currentUser.displayName || currentUser.email || 'User'} />
              <AvatarFallback className="text-3xl bg-muted text-muted-foreground">
                {currentUser.displayName ? currentUser.displayName.charAt(0).toUpperCase() : currentUser.email?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <CardTitle className="font-headline text-3xl text-primary">
              {currentUser.displayName || 'User Profile'}
            </CardTitle>
            <CardDescription>Manage your account details and preferences.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center space-x-3 p-3 bg-muted/30 rounded-md">
                <User className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Display Name</p>
                  <p className="font-medium text-foreground">{currentUser.displayName || 'Not set'}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-muted/30 rounded-md">
                <Mail className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Email Address</p>
                  <p className="font-medium text-foreground">{currentUser.email}</p>
                </div>
              </div>
              {(currentUser.role === 'admin' || currentUser.role === 'super_admin') && (
                <div className="flex items-center space-x-3 p-3 bg-muted/30 rounded-md">
                  <Shield className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Role</p>
                    <p className="font-medium text-foreground capitalize">{currentUser.role}</p>
                  </div>
                </div>
              )}
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
              <Button variant="outline" className="flex-1" onClick={() => setIsEditDialogOpen(true)}>
                <Edit3 className="mr-2 h-4 w-4" /> Edit Profile
              </Button>
              <Button onClick={handleLogout} variant="destructive" className="flex-1">
                Logout
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      <EditProfileDialog 
        isOpen={isEditDialogOpen} 
        onClose={() => setIsEditDialogOpen(false)} 
      />
    </PageWrapper>
  );
}
