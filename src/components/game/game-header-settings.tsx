
'use client';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/context/language-context';
import { useTheme } from 'next-themes';
import { Menu, Sun, Moon, Laptop, LayoutGrid, Layers, GanttChart, Languages } from 'lucide-react';

interface GameHeaderSettingsProps {
  tableViewMode: 'carousel' | 'scroll' | 'grid';
  onTableViewModeChange: () => void;
}

export function GameHeaderSettings({ tableViewMode, onTableViewModeChange }: GameHeaderSettingsProps) {
  const { t, setLanguage, language } = useLanguage();
  const { setTheme } = useTheme();

  const getTableViewModeIcon = () => {
    switch (tableViewMode) {
      case 'carousel': return <GanttChart className="mr-2 h-4 w-4" />;
      case 'scroll': return <LayoutGrid className="mr-2 h-4 w-4" />;
      case 'grid': return <Layers className="mr-2 h-4 w-4" />;
    }
  };

  const getTableViewModeText = () => {
     switch (tableViewMode) {
      case 'carousel': return t('viewModeScroll');
      case 'scroll': return t('viewModeGrid');
      case 'grid': return t('viewModeCarousel');
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon">
          <Menu className="h-5 w-5" />
          <span className="sr-only">{t('gameSettingsTitle')}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={onTableViewModeChange} className="md:hidden">
          {getTableViewModeIcon()}
          <span>{getTableViewModeText()}</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="md:hidden" />
        <DropdownMenuItem onClick={() => setLanguage(language === 'en' ? 'pt' : 'en')}>
            <Languages className="mr-2 h-4 w-4" />
            <span>{language === 'en' ? t('portuguese') : t('english')}</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => setTheme('light')}>
          <Sun className="mr-2 h-4 w-4" />
          <span>{t('light')}</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')}>
          <Moon className="mr-2 h-4 w-4" />
          <span>{t('dark')}</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')}>
          <Laptop className="mr-2 h-4 w-4" />
          <span>{t('system')}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
