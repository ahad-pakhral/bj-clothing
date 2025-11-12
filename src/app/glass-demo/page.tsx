'use client';

import { useState } from 'react';
import { InteractiveGlassCard } from '@/components/theme/InteractiveGlassCard';
import { GlassButton } from '@/components/ui/glass-button';
import { GlassInput } from '@/components/ui/glass-input';

export default function GlassDemoPage() {
  const [inputValue, setInputValue] = useState('');

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-center">Apple Liquid Glass Demo</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Interactive Glass Card */}
          <InteractiveGlassCard className="p-6">
            <h2 className="text-xl font-semibold mb-4">Interactive Glass Card</h2>
            <p className="mb-4">
              This card responds to mouse movement with dynamic lighting and perspective effects.
              Move your cursor around to see the glass surface react.
            </p>
            <GlassButton className="mt-4">
              Interactive Button
            </GlassButton>
          </InteractiveGlassCard>
          
          {/* Static Glass Card */}
          <div className="glass-card p-6">
            <h2 className="text-xl font-semibold mb-4">Static Glass Card</h2>
            <p className="mb-4">
              This card has the standard glass effect with blur, gradients, and noise texture.
            </p>
            <GlassButton className="mt-4">
              Static Button
            </GlassButton>
          </div>
          
          {/* Glass Input */}
          <div className="glass-card p-6">
            <h2 className="text-xl font-semibold mb-4">Glass Input</h2>
            <GlassInput 
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Type something..."
              className="w-full"
            />
            <p className="mt-4 text-sm">
              Glass input with focus effects and inner glow.
            </p>
          </div>
          
          {/* Glass Navigation */}
          <div className="glass-card p-6">
            <h2 className="text-xl font-semibold mb-4">Glass Navigation</h2>
            <div className="flex flex-wrap gap-2">
              <div className="glass-nav-link">Home</div>
              <div className="glass-nav-link">Products</div>
              <div className="glass-nav-link active">Demo</div>
            </div>
            <p className="mt-4 text-sm">
              Glass navigation links with hover and active states.
            </p>
          </div>
        </div>
        
        {/* Large Interactive Card */}
        <InteractiveGlassCard className="mt-8 p-8">
          <h2 className="text-2xl font-semibold mb-4">Large Interactive Glass Panel</h2>
          <p className="mb-4">
            This large panel demonstrates the full interactive glass effect with dynamic lighting,
            perspective transforms, and noise textures that respond to mouse movement.
          </p>
          <p className="mb-4">
            The effect simulates how light would refract through a real glass surface, creating
            realistic depth and movement.
          </p>
          <div className="flex gap-4 mt-6">
            <GlassButton>Primary Action</GlassButton>
            <GlassButton variant="secondary">Secondary Action</GlassButton>
          </div>
        </InteractiveGlassCard>
      </div>
    </div>
  );
}