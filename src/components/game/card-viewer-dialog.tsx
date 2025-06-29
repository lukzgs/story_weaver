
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
import { submitPrompt, submitPlayerCard } from '@/lib/game-service';

interface CardViewerDialogProps {
  card: Card | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  isStoryteller: boolean;
  gameId: string;
  promptSubmitted: boolean;
  userId: string;
  onCardSubmitted: (card: Card) => void;
  isCardSubmitted: boolean;
  viewOnly?: boolean;
}

export function CardViewerDialog({
  card,
  isOpen,
  onOpenChange,
  isStoryteller,
  gameId,
  promptSubmitted,
  userId,
  onCardSubmitted,
  isCardSubmitted,
  viewOnly = false,
}: CardViewerDialogProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset prompt when card changes or dialog opens
  useEffect(() => {
    if (isOpen) {
        setCurrentPrompt('');
    }
  }, [isOpen]);

  const handleSubmitPrompt = async () => {
    if (!card) return;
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
      await submitPrompt(gameId, userId, currentPrompt, card);
      onCardSubmitted(card);
      onOpenChange(false);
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

  const handlePlayerSubmitCard = async () => {
    if (!card) return;
    setIsSubmitting(true);
    try {
      await submitPlayerCard(gameId, userId, card);
      onCardSubmitted(card);
      onOpenChange(false);
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not submit your card.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!card) return null;

  const dialogTitle = viewOnly
    ? card.description
    : (isStoryteller ? t('storytellerCard') : t('yourCard'));


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-4">
        <DialogHeader>
          <DialogTitle className={viewOnly ? 'sr-only' : ''}>
            {dialogTitle}
          </DialogTitle>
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
        
        {!viewOnly && (
          <>
            {/* Storyteller's view */}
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
                <p className="text-center text-muted-foreground">{t('storytellerWaitingDescription')}</p>
            )}

            {/* Player's view */}
            {!isStoryteller && !promptSubmitted && (
                <p className="text-center text-muted-foreground">{t('waitingForPromptToSubmit')}</p>
            )}
            {!isStoryteller && promptSubmitted && (
                <DialogFooter>
                    <Button className="w-full" onClick={handlePlayerSubmitCard} disabled={isSubmitting || isCardSubmitted}>
                        {isSubmitting 
                            ? <Loader2 className="animate-spin" /> 
                            : isCardSubmitted 
                                ? t('cardAlreadySubmitted')
                                : t('submitCardButton')}
                    </Button>
                </DialogFooter>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
