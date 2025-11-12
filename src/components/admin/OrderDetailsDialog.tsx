
'use client';

import type { Order, OrderStatus } from '@/types';
import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Loader2, Info } from 'lucide-react';
import { Textarea } from '../ui/textarea';

interface OrderDetailsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
  onUpdateStatus: (orderId: string, newStatus: OrderStatus, courierDetails?: string) => Promise<void>;
  isSubmitting?: boolean;
}

const orderStatuses: OrderStatus[] = ['Pending', 'Processing', 'Handed to Courier', 'Delivered', 'Cancelled'];

export function OrderDetailsDialog({ isOpen, onClose, order, onUpdateStatus, isSubmitting }: OrderDetailsDialogProps) {
  const [currentStatus, setCurrentStatus] = useState<OrderStatus | undefined>(undefined);
  const [courierDetails, setCourierDetails] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (order) {
      setCurrentStatus(order.status);
      setCourierDetails(order.courierDetails || '');
    }
  }, [order]);

  if (!order) return null;

  const handleStatusChange = (newStatus: OrderStatus) => {
    setCurrentStatus(newStatus);
  };

  const handleSaveStatus = async () => {
    if (currentStatus && order) {
        if (currentStatus === 'Handed to Courier' && !courierDetails.trim()) {
            toast({
                title: "Courier Details Required",
                description: "Please provide courier details before marking the order as handed over.",
                variant: "destructive"
            });
            return;
        }
      await onUpdateStatus(order.id, currentStatus, courierDetails);
    }
  };
  
  const isSaveDisabled = currentStatus === order.status && courierDetails === (order.courierDetails || '');

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent className="sm:max-w-lg bg-card">
        <DialogHeader>
          <DialogTitle className="font-headline text-primary">Order Details: {order.id.substring(0,8)}...</DialogTitle>
          <DialogDescription>
            View items, customer information, and update order status.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
          <div className="space-y-2">
            <h4 className="font-semibold">Customer Information</h4>
            <p className="text-sm"><span className="text-muted-foreground">Name:</span> {order.customerName}</p>
            <p className="text-sm"><span className="text-muted-foreground">Email:</span> {order.customerEmail}</p>
            <p className="text-sm"><span className="text-muted-foreground">Order Date:</span> {format(new Date(order.date), "PPPp")}</p>
             {order.createdAt && <p className="text-sm"><span className="text-muted-foreground">Created:</span> {format(new Date(order.createdAt), "PPPp")}</p>}
            {order.updatedAt && <p className="text-sm"><span className="text-muted-foreground">Last Updated:</span> {format(new Date(order.updatedAt), "PPPp")}</p>}
          </div>

          <Separator />

          <div className="space-y-2">
            <h4 className="font-semibold">Shipping Address</h4>
            <p className="text-sm">{order.shippingAddress.street}</p>
            <p className="text-sm">{order.shippingAddress.city}, {order.shippingAddress.postalCode}</p>
            <p className="text-sm">{order.shippingAddress.country}</p>
          </div>

          <Separator />
          
          <div className="space-y-2">
            <h4 className="font-semibold">Special Instructions</h4>
            {order.orderNotes && order.orderNotes.trim() !== '' ? (
              <Alert>
                  <Info className="h-4 w-4" />
                  <AlertTitle>Customer Notes</AlertTitle>
                  <AlertDescription className="whitespace-pre-wrap">
                      {order.orderNotes}
                  </AlertDescription>
              </Alert>
            ) : (
              <p className="text-sm text-muted-foreground italic">No special instructions provided.</p>
            )}
          </div>

          <Separator />


          <div className="space-y-2">
            <h4 className="font-semibold">Order Items ({order.items.length})</h4>
            {order.items.map((item, index) => (
              <div key={index} className="flex justify-between items-center text-sm p-2 bg-muted/30 rounded-md">
                <div>
                  <p className="font-medium">{item.productName}</p>
                  <p className="text-xs text-muted-foreground">Qty: {item.quantity} &times; PKR {item.price.toLocaleString()}</p>
                </div>
                <p className="font-medium">PKR {(item.price * item.quantity).toLocaleString()}</p>
              </div>
            ))}
             <Separator className="my-2"/>
              <div className="flex justify-between items-center text-sm">
                <p>Subtotal:</p>
                <p>PKR {order.subtotal.toLocaleString()}</p>
              </div>
               <div className="flex justify-between items-center text-sm">
                <p>Shipping:</p>
                <p>PKR {order.shippingCost.toLocaleString()}</p>
              </div>
            <div className="flex justify-between items-center text-lg font-semibold pt-2 border-t mt-2">
              <p>Total Amount:</p>
              <p>PKR {order.totalAmount.toLocaleString()}</p>
            </div>
          </div>
          
          <Separator />

          <div className="space-y-2">
            <Label htmlFor="status" className="font-semibold">Order Status</Label>
            <Select 
              value={currentStatus} 
              onValueChange={(value: OrderStatus) => handleStatusChange(value)}
              disabled={isSubmitting}
            >
              <SelectTrigger id="status" className="w-full bg-background">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                {orderStatuses.map(status => (
                  <SelectItem key={status} value={status}>{status}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {currentStatus === 'Handed to Courier' && (
              <div className="space-y-2">
                <Label htmlFor="courierDetails" className="font-semibold">Courier Details (Tracking Info)*</Label>
                <Textarea 
                    id="courierDetails"
                    value={courierDetails}
                    onChange={(e) => setCourierDetails(e.target.value)}
                    placeholder="e.g., TCS - Tracking #123456789"
                    disabled={isSubmitting}
                    required
                />
              </div>
          )}

        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Close</Button>
          <Button 
            type="button" 
            onClick={handleSaveStatus} 
            className="bg-primary hover:bg-primary/90 text-primary-foreground" 
            disabled={isSaveDisabled || isSubmitting}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isSubmitting ? "Updating..." : "Update Status"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
