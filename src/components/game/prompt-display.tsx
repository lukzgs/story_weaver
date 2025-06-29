'use client';
import { useLanguage } from '@/context/language-context';

interface PromptDisplayProps {
  isStoryteller: boolean;
  cardDescription: string;
}

export function PromptDisplay({ isStoryteller }: PromptDisplayProps) {
  const { t } = useLanguage();

  return (
    <div className="p-4 rounded-lg bg-card/80 shadow-lg text-center backdrop-blur-sm min-h-[120px] flex flex-col justify-center items-center">
      {isStoryteller ? (
        <div className="flex flex-col gap-2">
            <p className="font-headline text-2xl text-foreground">{t('storytellerInstruction')}</p>
            <p className="text-sm text-muted-foreground">{t('storytellerHint')}</p>
        </div>
      ) : (
        <p className="font-headline text-2xl text-foreground">{t('storytellerChoosingPrompt')}</p>
      )}
    </div>
  );
}
