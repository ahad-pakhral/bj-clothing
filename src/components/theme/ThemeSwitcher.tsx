'use client';

import { useTheme } from '@/components/theme/ThemeProvider';
import { Button } from '@/components/ui/button';

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sparkles, Monitor } from 'lucide-react';

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  
  const ButtonComponent = Button;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <ButtonComponent variant="ghost" size="icon" aria-label="Select theme">
          <Monitor className="h-5 w-5" />
        </ButtonComponent>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme('default')}>
          <Monitor className="mr-2 h-4 w-4" />
          <span>Default Theme</span>
        </DropdownMenuItem>

      </DropdownMenuContent>
    </DropdownMenu>
  );
}