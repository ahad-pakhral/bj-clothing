'use client';

import { Card, CardContent } from '@/components/ui/card';

interface ThemePreviewProps {
  themeName: string;
  themeLabel: string;
  isActive: boolean;
  onSelect: (themeName: string) => void;
}

export function ThemePreview({ themeName, themeLabel, isActive, onSelect }: ThemePreviewProps) {
  return (
    <Card 
      className={`cursor-pointer transition-all hover:shadow-lg ${isActive ? 'ring-2 ring-primary' : ''}`}
      onClick={() => onSelect(themeName)}
    >
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-medium">{themeLabel}</h3>
            <p className="text-sm text-muted-foreground">{themeName}</p>
          </div>
          {isActive && (
            <div className="h-3 w-3 rounded-full bg-primary"></div>
          )}
        </div>
        
        {/* Theme preview visualization */}
        <div className="mt-4 h-24 rounded-md border bg-muted relative overflow-hidden">
          {/* Header preview */}
          <div className="h-6 bg-primary/20 flex items-center px-2">
            <div className="h-3 w-3 rounded-full bg-primary/30 mr-1"></div>
            <div className="h-3 w-3 rounded-full bg-primary/30 mr-1"></div>
            <div className="h-3 w-3 rounded-full bg-primary/30"></div>
          </div>
          
          {/* Content preview */}
          <div className="p-2">
            <div className="h-3 w-3/4 bg-primary/10 rounded mb-2"></div>
            <div className="h-3 w-full bg-primary/5 rounded mb-2"></div>
            <div className="h-3 w-5/6 bg-primary/5 rounded"></div>
          </div>
          
          {/* Glass effect overlay for glass theme */}
          {themeName === 'glass' && (
            <div className="absolute inset-0 bg-white/20 backdrop-blur-sm border border-white/30 rounded-md flex items-center justify-center">
              <div className="text-xs font-medium text-white/80 bg-black/20 px-2 py-1 rounded-full">
                Glass Effect
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}