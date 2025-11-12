
'use client';

import { ThemeManager } from './ThemeManager';

interface ThemeSelectorFormProps {
  initialTheme?: string;
  onSaveSuccess?: () => void;
  isSubmittingParent?: boolean;
}

export function ThemeSelectorForm({ initialTheme, onSaveSuccess, isSubmittingParent }: ThemeSelectorFormProps) {
  return (
    <ThemeManager 
      initialTheme={initialTheme}
      onSaveSuccess={onSaveSuccess}
      isSubmittingParent={isSubmittingParent}
    />
  );
}
