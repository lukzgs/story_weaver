
'use client';
import { useState } from 'react';
import { useLanguage } from '@/context/language-context';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { submitPrompt } from '@/lib/game-service';

interface PromptDisplayProps {
  gameId: string;
  isStoryteller: boolean;
  prompt: string | undefined;
  isCardSelected: boolean;
}

export function PromptDisplay({ gameId, isStoryteller, prompt, isCardSelected }: PromptDisplayProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitPrompt = async () => {
    if (currentPrompt.trim().length < 3) {
      toast({
        variant: 'destructive',
        title: t('promptTooShortTitle'),
        description: t('promptTooShortDescription'),
      });
      return;
    }
    setIsSubmitting(true);
    try {
      await submitPrompt(gameId, currentPrompt);
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: t('promptErrorTitle'),
        description: t('promptErrorDescription'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isStoryteller) {
    if (prompt) { // A prompt for this round has been submitted
      return (
        <div className="p-4 rounded-lg bg-card/80 shadow-lg text-center backdrop-blur-sm min-h-[120px] flex flex-col justify-center items-center gap-2">
            <p className="text-sm text-muted-foreground">{t('yourPrompt')}</p>
            <p className="font-headline text-2xl text-foreground">"{prompt}"</p>
            <p className="text-sm text-muted-foreground mt-2">{t('waitingForPlayers')}</p>
        </div>
      );
    }

    if (!isCardSelected) { // Must select a card first
      return (
        <div className="p-4 rounded-lg bg-card/80 shadow-lg text-center backdrop-blur-sm min-h-[120px] flex flex-col justify-center items-center">
          <div className="flex flex-col gap-2">
            <p className="font-headline text-2xl text-foreground">{t('storytellerInstruction')}</p>
            <p className="text-sm text-muted-foreground">{t('storytellerHint')}</p>
          </div>
        </div>
      );
    }

    // Selected a card, now needs to input a prompt
    return (
      <div className="p-4 rounded-lg bg-card/80 shadow-lg text-center backdrop-blur-sm min-h-[120px] flex flex-col justify-center items-center gap-4">
        <p className="font-headline text-xl text-foreground">{t('enterYourPrompt')}</p>
        <div className="flex w-full max-w-md items-center space-x-2">
          <Input
            type="text"
            placeholder={t('promptPlaceholder')}
            value={currentPrompt}
            onChange={(e) => setCurrentPrompt(e.target.value)}
            disabled={isSubmitting}
            maxLength={100}
            className="text-base"
          />
          <Button onClick={handleSubmitPrompt} disabled={isSubmitting || currentPrompt.trim().length < 3}>
            {isSubmitting ? <Loader2 className="animate-spin" /> : t('submitPromptButton')}
          </Button>
        </div>
      </div>
    );
  }

  // View for non-storyteller players
  if (prompt) {
    return (
      <div className="p-4 rounded-lg bg-card/80 shadow-lg text-center backdrop-blur-sm min-h-[120px] flex flex-col justify-center items-center gap-2">
         <p className="text-sm text-muted-foreground">{t('storytellerPrompt')}</p>
        <p className="font-headline text-2xl text-foreground">"{prompt}"</p>
      </div>
    );
  }

  // Non-storyteller, waiting for prompt
  return (
    <div className="p-4 rounded-lg bg-card/80 shadow-lg text-center backdrop-blur-sm min-h-[120px] flex flex-col justify-center items-center">
      <p className="font-headline text-2xl text-foreground">{t('storytellerChoosingPrompt')}</p>
    </div>
  );
}
