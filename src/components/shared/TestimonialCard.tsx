
import Image from 'next/image';
import type { Testimonial } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Star } from 'lucide-react';

interface TestimonialCardProps {
  testimonial: Testimonial;
}

export function TestimonialCard({ testimonial }: TestimonialCardProps) {
  return (
    <Card className="h-full shadow-lg border-primary/10">
      <CardContent className="p-6 flex flex-col items-center text-center">
        {testimonial.image && (
          <Image
            src={testimonial.image}
            alt={testimonial.name}
            width={80}
            height={80}
            className="rounded-full mb-4 border-2 border-primary"
          />
        )}
        <div className="flex mb-2">
          {Array(Math.floor(testimonial.rating)).fill(null).map((_, i) => (
            <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
          ))}
          {testimonial.rating % 1 !== 0 && (
             <Star key="half" className="w-5 h-5 fill-yellow-400 text-yellow-400" style={{ clipPath: 'inset(0 50% 0 0)' }} />
          )}
        </div>
        <p className="text-muted-foreground italic mb-3">&quot;{testimonial.review}&quot;</p>
        <p className="font-semibold font-headline text-primary">{testimonial.name}</p>
      </CardContent>
    </Card>
  );
}

