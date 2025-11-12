
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import type { FAQ, FAQInput } from '@/types';
import { getFaqs, addFaq, updateFaq, deleteFaq } from '@/services/faqService';
import { Loader2, PlusCircle, Edit, Trash2, Save, ArrowUp, ArrowDown } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";


export function FaqsManager() {
  const { toast } = useToast();
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFaqDialogOpen, setIsFaqDialogOpen] = useState(false);
  const [currentFaq, setCurrentFaq] = useState<Partial<FAQInput & { id?: string }>>({ question: '', answer: '', order: 0 });
  const [faqToDelete, setFaqToDelete] = useState<FAQ | null>(null);

  const fetchFaqsData = async () => {
    setInitialLoading(true);
    try {
      const data = await getFaqs();
      setFaqs(data.sort((a,b) => (a.order || 0) - (b.order || 0)));
    } catch (error) {
      toast({ title: "Error Loading FAQs", description: (error as Error).message, variant: "destructive" });
    } finally {
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    fetchFaqsData();
  }, [toast]);

  const handleOpenDialog = (faq?: FAQ) => {
    if (faq) {
      setCurrentFaq({ id: faq.id, question: faq.question, answer: faq.answer, order: faq.order });
    } else {
      setCurrentFaq({ question: '', answer: '', order: faqs.length > 0 ? Math.max(...faqs.map(f => f.order || 0)) + 1 : 0 });
    }
    setIsFaqDialogOpen(true);
  };

  const handleSaveFaq = async () => {
    if (!currentFaq.question?.trim() || !currentFaq.answer?.trim()) {
      toast({ title: "Validation Error", description: "Question and Answer cannot be empty.", variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    try {
      const faqData: FAQInput = {
        question: currentFaq.question,
        answer: currentFaq.answer,
        order: Number(currentFaq.order) || 0,
      };
      if (currentFaq.id) {
        await updateFaq(currentFaq.id, faqData);
        toast({ title: "FAQ Updated" });
      } else {
        await addFaq(faqData);
        toast({ title: "FAQ Added" });
      }
      setIsFaqDialogOpen(false);
      await fetchFaqsData(); // Refresh list
    } catch (error) {
      toast({ title: "Error Saving FAQ", description: (error as Error).message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirmation = (faq: FAQ) => {
    setFaqToDelete(faq);
  };

  const handleConfirmDelete = async () => {
    if (!faqToDelete) return;
    setIsSubmitting(true);
    try {
      await deleteFaq(faqToDelete.id);
      toast({ title: "FAQ Deleted" });
      setFaqToDelete(null);
      await fetchFaqsData(); // Refresh list
    } catch (error) {
      toast({ title: "Error Deleting FAQ", description: (error as Error).message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleMoveFaq = async (faqId: string, direction: 'up' | 'down') => {
    const currentIndex = faqs.findIndex(f => f.id === faqId);
    if (currentIndex === -1) return;

    const newFaqs = [...faqs];
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;

    if (targetIndex < 0 || targetIndex >= newFaqs.length) return; // Boundary check

    // Swap order values
    const currentOrder = newFaqs[currentIndex].order || 0;
    newFaqs[currentIndex].order = newFaqs[targetIndex].order || 0;
    newFaqs[targetIndex].order = currentOrder;
    
    // Optimistically update UI
    newFaqs.sort((a,b) => (a.order || 0) - (b.order || 0));
    setFaqs(newFaqs);

    setIsSubmitting(true);
    try {
      // Update both FAQs in Firestore
      await Promise.all([
        updateFaq(newFaqs[currentIndex].id, { order: newFaqs[currentIndex].order }),
        updateFaq(newFaqs[targetIndex].id, { order: newFaqs[targetIndex].order })
      ]);
      toast({ title: "FAQ Order Updated" });
      // No need to fetchFaqsData if optimistic update is correct and only order changed
    } catch (error) {
      toast({ title: "Error Reordering FAQ", description: (error as Error).message, variant: "destructive" });
      await fetchFaqsData(); // Re-fetch to correct UI on error
    } finally {
      setIsSubmitting(false);
    }
  };


  if (initialLoading) {
    return (
      <div className="flex justify-center items-center min-h-[200px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="ml-2 text-muted-foreground">Loading FAQs...</p>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="font-headline text-2xl text-primary">Manage FAQs</CardTitle>
          <CardDescription>Add, edit, or remove frequently asked questions.</CardDescription>
        </div>
        <Button onClick={() => handleOpenDialog()} disabled={isSubmitting}>
          <PlusCircle className="mr-2 h-4 w-4" /> Add FAQ
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {faqs.length === 0 && !initialLoading && (
          <p className="text-muted-foreground text-center py-4">No FAQs found. Click "Add FAQ" to create one.</p>
        )}
        {faqs.map((faq, index) => (
          <Card key={faq.id} className="p-4 bg-muted/30">
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-semibold text-primary">{faq.question}</h4>
                <p className="text-sm text-muted-foreground mt-1 whitespace-pre-line">{faq.answer}</p>
                <p className="text-xs text-muted-foreground mt-2">Order: {faq.order}</p>
              </div>
              <div className="flex items-center space-x-1 shrink-0">
                 <Button variant="ghost" size="icon" onClick={() => handleMoveFaq(faq.id, 'up')} disabled={index === 0 || isSubmitting} className="hover:text-primary">
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleMoveFaq(faq.id, 'down')} disabled={index === faqs.length - 1 || isSubmitting} className="hover:text-primary">
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(faq)} disabled={isSubmitting} className="hover:text-primary">
                  <Edit className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDeleteConfirmation(faq)} disabled={isSubmitting} className="hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </CardContent>

      {/* FAQ Add/Edit Dialog */}
      <Dialog open={isFaqDialogOpen} onOpenChange={setIsFaqDialogOpen}>
        <DialogContent className="sm:max-w-lg bg-card">
          <DialogHeader>
            <DialogTitle className="font-headline text-primary">{currentFaq.id ? 'Edit FAQ' : 'Add New FAQ'}</DialogTitle>
            <DialogDescription>
              {currentFaq.id ? 'Update the question and answer.' : 'Enter the new question and answer.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="faq-question">Question</Label>
              <Input id="faq-question" value={currentFaq.question || ''} onChange={(e) => setCurrentFaq(prev => ({ ...prev, question: e.target.value }))} className="bg-background" disabled={isSubmitting} />
            </div>
            <div>
              <Label htmlFor="faq-answer">Answer</Label>
              <Textarea id="faq-answer" value={currentFaq.answer || ''} onChange={(e) => setCurrentFaq(prev => ({ ...prev, answer: e.target.value }))} className="bg-background" rows={5} disabled={isSubmitting} />
            </div>
             <div>
              <Label htmlFor="faq-order">Display Order</Label>
              <Input id="faq-order" type="number" value={currentFaq.order === undefined ? '' : currentFaq.order} onChange={(e) => setCurrentFaq(prev => ({ ...prev, order: e.target.value === '' ? undefined : parseInt(e.target.value, 10) || 0 }))} className="bg-background" disabled={isSubmitting} />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline" disabled={isSubmitting}>Cancel</Button></DialogClose>
            <Button onClick={handleSaveFaq} className="bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isSubmitting ? 'Saving...' : 'Save FAQ'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!faqToDelete} onOpenChange={(open) => !open && setFaqToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the FAQ: <br/>
              <strong className="mt-2 block">&quot;{faqToDelete?.question}&quot;</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setFaqToDelete(null)} disabled={isSubmitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete} disabled={isSubmitting} className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
