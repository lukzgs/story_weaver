
'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2 } from 'lucide-react';
import type { Card } from '@/lib/types';
import { useLanguage } from '@/context/language-context';
import { useToast } from '@/hooks/use-toast';
import { submitPrompt } from '@/lib/game-service';

interface CardViewerDialogProps {
  card: Card | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  isStoryteller: boolean;
  gameId: string;
  promptSubmitted: boolean;
}

export function CardViewerDialog({
  card,
  isOpen,
  onOpenChange,
  isStoryteller,
  gameId,
  promptSubmitted,
}: CardViewerDialogProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset prompt when card changes
  useEffect(() => {
    if (card) {
        setCurrentPrompt('');
    }
  }, [card]);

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
      onOpenChange(false); // Close dialog on success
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

  const handlePlayerSubmitCard = () => {
    // TODO: Implement actual card submission logic
    toast({ description: 'Card submitted! (Functionality coming soon)' });
    onOpenChange(false);
  }

  if (!card) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-4">
        <DialogHeader>
          <DialogTitle>{isStoryteller ? t('storytellerCard') : t('yourCard')}</DialogTitle>
        </DialogHeader>
        <div className="relative aspect-[7/10] w-full rounded-lg overflow-hidden my-4">
          <Image
            src={card.imageUrl}
            alt={card.description}
            fill
            className="object-cover"
            sizes="50vw"
            data-ai-hint={card.description}
          />
        </div>
        {isStoryteller && !promptSubmitted && (
          <div className="space-y-4">
              <DialogDescription>{t('enterYourPrompt')}</DialogDescription>
              <div className="flex w-full items-center space-x-2">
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
        )}
        {isStoryteller && promptSubmitted && (
            <p className="text-center text-muted-foreground">{t('promptAlreadySubmitted')}</p>
        )}
        {!isStoryteller && promptSubmitted && (
             <DialogFooter>
                <Button className="w-full" onClick={handlePlayerSubmitCard}>{t('submitCardButton')}</Button>
             </DialogFooter>
        )}
         {!isStoryteller && !promptSubmitted && (
            <p className="text-center text-muted-foreground">{t('waitingForPromptToSubmit')}</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
