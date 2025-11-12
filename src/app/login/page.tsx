
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { useToast } from "@/hooks/use-toast";

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsPasswordSetup, setNeedsPasswordSetup] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [settingPassword, setSettingPassword] = useState(false);
  const { logIn } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await logIn(email, password);
      toast({ title: "Login Successful", description: "Welcome back!" });
      
      // Check for redirect query param first
      const urlParams = new URLSearchParams(window.location.search);
      const redirectTo = urlParams.get('redirect');
      
      if (redirectTo) {
        router.push(redirectTo);
      } else {
        // Redirect based on user role
        const userRole = result?.user?.role?.toLowerCase() || 'user';
        if (userRole === 'admin' || userRole === 'super_admin') {
          router.push('/admin');
        } else {
          router.push('/'); // Redirect normal users to homepage
        }
      }
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to log in. Please check your credentials.';
      setError(errorMessage);
      
      // Check if user needs to set password
      if (errorMessage.includes('Account setup incomplete') || errorMessage.includes('reset your password')) {
        setNeedsPasswordSetup(true);
        toast({ 
          title: "Password Setup Required", 
          description: "Please set a password for your account.", 
          variant: "default",
          duration: 5000,
        });
      } else {
        toast({ title: "Login Failed", description: errorMessage, variant: "destructive" });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    setSettingPassword(true);
    try {
      const response = await fetch('/api/auth/set-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password: newPassword }),
      });
      
      const data = await response.json();
      
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to set password');
      }
      
      toast({ title: "Password Set", description: "Your password has been set. You can now log in." });
      setNeedsPasswordSetup(false);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setError(err.message || 'Failed to set password');
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSettingPassword(false);
    }
  };

  return (
    <PageWrapper>
      <div className="container flex items-center justify-center min-h-[calc(100vh-200px)] py-6 md:py-12">
        <Card className="w-full max-w-md shadow-2xl border-primary/20">
          <CardHeader className="text-center">
            <CardTitle className="font-headline text-3xl text-primary">Login</CardTitle>
            <CardDescription>Access your BJ CLOTHING account.</CardDescription>
          </CardHeader>
          <CardContent>
            {needsPasswordSetup ? (
              <form onSubmit={handleSetPassword} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    className="bg-background"
                  />
                  <p className="text-xs text-muted-foreground">Must be at least 6 characters</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="bg-background"
                  />
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <div className="flex gap-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="flex-1"
                    onClick={() => {
                      setNeedsPasswordSetup(false);
                      setError(null);
                      setNewPassword('');
                      setConfirmPassword('');
                    }}
                    disabled={settingPassword}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground" 
                    disabled={settingPassword}
                  >
                    {settingPassword ? 'Setting Password...' : 'Set Password'}
                  </Button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="bg-background"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="bg-background"
                  />
                  <div className="flex justify-end">
                      <Button variant="link" asChild className="p-0 text-sm h-auto text-primary hover:text-antique-gold">
                          <Link href="/forgot-password">Forgot password?</Link>
                      </Button>
                  </div>
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" disabled={loading}>
                  {loading ? 'Logging in...' : 'Login'}
                </Button>
              </form>
            )}
          </CardContent>
          <CardFooter className="flex flex-col items-center space-y-2">
            <p className="text-sm text-muted-foreground">
              Don&apos;t have an account?{' '}
              <Button variant="link" asChild className="p-0 text-primary hover:text-antique-gold">
                <Link href="/signup">Sign up here</Link>
              </Button>
            </p>
          </CardFooter>
        </Card>
      </div>
    </PageWrapper>
  );
}
