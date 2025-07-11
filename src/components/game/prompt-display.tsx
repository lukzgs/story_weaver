
'use client';
import { useLanguage } from '@/context/language-context';

interface PromptDisplayProps {
  isStoryteller: boolean;
  prompt: string | undefined;
}

export function PromptDisplay({ isStoryteller, prompt }: PromptDisplayProps) {
  const { t } = useLanguage();

  const containerClasses = "p-[clamp(0.5rem,1vw,1rem)] rounded-lg bg-card/80 shadow-lg text-center backdrop-blur-sm min-h-[clamp(80px,10vh,120px)] flex flex-col justify-center items-center";
  const textClasses = "font-headline text-foreground text-[clamp(1.25rem,3vw,2.5rem)]";
  const subTextClasses = "text-sm text-muted-foreground";

  if (isStoryteller) {
    if (prompt) { // A prompt for this round has been submitted
      return (
        <div className={`${containerClasses} gap-2`}>
            <p className={subTextClasses}>{t('yourPrompt')}</p>
            <p className={textClasses}>"{prompt}"</p>
            <p className={`${subTextClasses} mt-2`}>{t('waitingForPlayers')}</p>
        </div>
      );
    }

    // Must select a card first to give a prompt
    return (
      <div className={containerClasses}>
        <div className="flex flex-col gap-2">
          <p className={textClasses}>{t('storytellerInstruction')}</p>
          <p className={subTextClasses}>{t('storytellerHint')}</p>
        </div>
      </div>
    );
  }

  // View for non-storyteller players
  if (prompt) {
    return (
      <div className={`${containerClasses} gap-2`}>
         <p className={subTextClasses}>{t('storytellerPrompt')}</p>
        <p className={textClasses}>"{prompt}"</p>
      </div>
    );
  }

  // Non-storyteller, waiting for prompt
  return (
    <div className="p-4 rounded-lg bg-card/80 shadow-lg text-center backdrop-blur-sm min-h-[80px] flex justify-center items-center">
      <p className="font-body text-foreground text-[clamp(1.125rem,2vw,1.75rem)]">{t('storytellerChoosingPrompt')}</p>
    </div>
  );
}
