
'use client';
import { useLanguage } from '@/context/language-context';

interface PromptDisplayProps {
  isStoryteller: boolean;
  prompt: string | undefined;
}

export function PromptDisplay({ isStoryteller, prompt }: PromptDisplayProps) {
  const { t } = useLanguage();

  if (isStoryteller) {
    if (prompt) { // A prompt for this round has been submitted
      return (
        <div className="p-4 rounded-lg bg-card/80 shadow-lg text-center backdrop-blur-sm min-h-[120px] flex flex-col justify-center items-center gap-2">
            <p className="text-sm text-muted-foreground">{t('yourPrompt')}</p>
            <p className="font-headline text-2xl lg:text-3xl xl:text-4xl fhd:text-5xl text-foreground">"{prompt}"</p>
            <p className="text-sm text-muted-foreground mt-2">{t('waitingForPlayers')}</p>
        </div>
      );
    }

    // Must select a card first to give a prompt
    return (
      <div className="p-4 rounded-lg bg-card/80 shadow-lg text-center backdrop-blur-sm min-h-[120px] flex flex-col justify-center items-center">
        <div className="flex flex-col gap-2">
          <p className="font-headline text-2xl lg:text-3xl xl:text-4xl fhd:text-5xl text-foreground">{t('storytellerInstruction')}</p>
          <p className="text-sm text-muted-foreground">{t('storytellerHint')}</p>
        </div>
      </div>
    );
  }

  // View for non-storyteller players
  if (prompt) {
    return (
      <div className="p-4 rounded-lg bg-card/80 shadow-lg text-center backdrop-blur-sm min-h-[120px] flex flex-col justify-center items-center gap-2">
         <p className="text-sm text-muted-foreground">{t('storytellerPrompt')}</p>
        <p className="font-headline text-2xl lg:text-3xl xl:text-4xl fhd:text-5xl text-foreground">"{prompt}"</p>
      </div>
    );
  }

  // Non-storyteller, waiting for prompt
  return (
    <div className="p-4 rounded-lg bg-card/80 shadow-lg text-center backdrop-blur-sm min-h-[120px] flex flex-col justify-center items-center">
      <p className="font-headline text-2xl lg:text-3xl xl:text-4xl fhd:text-5xl text-foreground">{t('storytellerChoosingPrompt')}</p>
    </div>
  );
}
