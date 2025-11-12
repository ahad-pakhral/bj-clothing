
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import type { ContactInfoInput } from '@/types';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { updateSiteSettings } from '@/services/homepageConfigService';

interface ContactInfoFormProps {
  initialContactInfo?: ContactInfoInput;
  onSaveSuccess?: () => void;
  isSubmittingParent?: boolean;
}

export function ContactInfoForm({ initialContactInfo, onSaveSuccess, isSubmittingParent }: ContactInfoFormProps) {
  const { toast } = useToast();
  const { currentUser } = useAuth();
  const [formState, setFormState] = useState<ContactInfoInput>({
    email: '',
    phone: '',
    address: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialContactInfo) {
      setFormState({
        email: initialContactInfo.email || '',
        phone: initialContactInfo.phone || '',
        address: initialContactInfo.address || '',
      });
    }
  }, [initialContactInfo]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormState(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const userRole = currentUser?.role?.toLowerCase();
    if (userRole !== 'admin' && userRole !== 'super_admin') {
      toast({ title: "Permission Denied", variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    try {
      await updateSiteSettings({ contactInfo: formState });
      
      toast({ title: "Contact Information Updated", description: "Your changes have been saved." });
      if (onSaveSuccess) onSaveSuccess();
    } catch (error: any) {
      toast({ title: "Error Saving Contact Info", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const actualIsSubmitting = isSubmitting || isSubmittingParent;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-xl text-primary">Store Contact Information</CardTitle>
        <CardDescription>Edit the contact details displayed on your Contact Us page.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="email">Contact Email</Label>
            <Input id="email" name="email" type="email" value={formState.email} onChange={handleChange} className="bg-background" disabled={actualIsSubmitting} />
          </div>
          <div>
            <Label htmlFor="phone">Contact Phone</Label>
            <Input id="phone" name="phone" type="tel" value={formState.phone} onChange={handleChange} className="bg-background" disabled={actualIsSubmitting} />
          </div>
          <div>
            <Label htmlFor="address">Store Address / Mailing Address</Label>
            <Textarea id="address" name="address" value={formState.address} onChange={handleChange} className="bg-background" rows={4} disabled={actualIsSubmitting} />
          </div>
          <Button type="submit" className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground" disabled={actualIsSubmitting}>
            {actualIsSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Contact Information
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
