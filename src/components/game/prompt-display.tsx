
'use client';
import { useLanguage } from '@/context/language-context';

interface PromptDisplayProps {
  isStoryteller: boolean;
  prompt: string | undefined;
}

export function PromptDisplay({ isStoryteller, prompt }: PromptDisplayProps) {
  const { t } = useLanguage();

  const containerClasses = "p-[clamp(1rem,2vw,1.5rem)] rounded-lg bg-card/80 shadow-lg text-center backdrop-blur-sm min-h-[clamp(120px,15vh,200px)] flex flex-col justify-center items-center";
  const textClasses = "font-headline text-foreground text-[clamp(1.5rem,4vw,3.75rem)]";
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
    <div className={containerClasses}>
      <p className={textClasses}>{t('storytellerChoosingPrompt')}</p>
    </div>
  );
}
