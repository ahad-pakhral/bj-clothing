
'use client';

import type { Review } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Star, MessageCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface ReviewListProps {
  reviews: Review[];
}

export function ReviewList({ reviews }: ReviewListProps) {
  if (reviews.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-lg h-full">
        <MessageCircle className="h-12 w-12 text-muted-foreground/50 mb-4" />
        <h4 className="font-semibold text-lg text-muted-foreground">No Reviews Yet</h4>
        <p className="text-sm text-muted-foreground">Be the first to share your thoughts on this product!</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {reviews.map((review) => (
        <div key={review.id} className="flex items-start space-x-4">
          <Avatar>
            <AvatarImage src={`https://avatar.vercel.sh/${review.userId}.png`} alt={review.displayName} />
            <AvatarFallback>{review.displayName.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-foreground">{review.displayName}</p>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
              </p>
            </div>
            <div className="flex items-center my-1">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-4 h-4 ${i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`}
                />
              ))}
            </div>
            <p className="text-sm text-muted-foreground whitespace-pre-line">{review.text}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
