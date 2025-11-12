'use client';

import { useEffect, useRef } from 'react';

interface InteractiveGlassCardProps {
  children: React.ReactNode;
  className?: string;
}

export function InteractiveGlassCard({ children, className = '' }: InteractiveGlassCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Add the interactive-glass class to the card
    if (cardRef.current) {
      cardRef.current.classList.add('interactive-glass');
    }
  }, []);

  return (
    <div 
      ref={cardRef}
      className={`glass-card ${className}`}
    >
      {children}
    </div>
  );
}