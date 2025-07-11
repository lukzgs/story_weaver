
'use client';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/context/language-context';
import { useTheme } from 'next-themes';
import { Menu, Sun, Moon, Laptop, LayoutGrid, Layers, GanttChart } from 'lucide-react';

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
      case 'carousel': return t('scrollView');
      case 'scroll': return t('gridView');
      case 'grid': return t('carouselView');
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
        <DropdownMenuLabel>{t('gameSettingsTitle')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onTableViewModeChange} className="md:hidden">
          {getTableViewModeIcon()}
          <span>{getTableViewModeText()}</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="md:hidden" />
        <DropdownMenuLabel>{t('toggleLanguage')}</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => setLanguage('en')} disabled={language === 'en'}>
          {t('english')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setLanguage('pt')} disabled={language === 'pt'}>
          {t('portuguese')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>{t('toggleTheme')}</DropdownMenuLabel>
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
