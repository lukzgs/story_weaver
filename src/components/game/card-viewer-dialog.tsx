
'use client';

import { useState, useEffect } from 'react';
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
import { Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Card, SubmittedCard } from '@/lib/types';
import { useLanguage } from '@/context/language-context';
import { useToast } from '@/hooks/use-toast';
import { submitPrompt, submitPlayerCard, submitVote } from '@/lib/game-service';
import { cn } from '@/lib/utils';

interface CardViewerDialogProps {
  card: Card | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  isStoryteller: boolean;
  gameId: string;
  userId: string;
  viewOnly?: boolean;
  
  // For hand submission
  promptSubmitted?: boolean;
  onCardSubmitted?: (card: Card) => void;
  isCardSubmitted?: boolean;

  // For voting
  isVotingSession?: boolean;
  submittedCardForVote?: SubmittedCard | null;
  hasVoted?: boolean;

  // For navigation
  cardList?: (Card | SubmittedCard)[];
  onNavigate?: (direction: 'prev' | 'next') => void;
}

export function CardViewerDialog({
  card,
  isOpen,
  onOpenChange,
  isStoryteller,
  gameId,
  userId,
  viewOnly = false,
  promptSubmitted,
  onCardSubmitted = () => {},
  isCardSubmitted,
  isVotingSession,
  submittedCardForVote,
  hasVoted,
  cardList,
  onNavigate,
}: CardViewerDialogProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset internal state when dialog opens
  useEffect(() => {
    if (isOpen) {
        setCurrentPrompt('');
        setIsSubmitting(false);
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
      onOpenChange(false);
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: t('errorTitle'),
        description: t('submitCardError'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVote = async () => {
    if (!submittedCardForVote) return;
    setIsSubmitting(true);
    try {
      await submitVote(gameId, userId, submittedCardForVote.playerId);
      onOpenChange(false);
      toast({
        description: t('voteSubmitted'),
      });
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: t('voteErrorTitle'),
        description: error instanceof Error ? error.message : t('voteErrorDescription'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const cardToDisplay = isVotingSession ? submittedCardForVote?.card : card;

  if (!cardToDisplay) return null;

  const getDialogTitle = () => {
    if (viewOnly) return t('yourCard');
    if (isVotingSession) return t('voteForThisCardTitle');
    if (isStoryteller) return t('storytellerCard');
    return t('yourCard');
  }

  const canNavigate = onNavigate && cardList && cardList.length > 1;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className={cn(
        "max-w-xl p-4",
        "md:translate-x-[calc(-50%_+_8rem)]",
        "lg:translate-x-[calc(-50%_+_9rem)]",
        "xl:translate-x-[calc(-50%_+_10rem)]",
        "2xl:translate-x-[calc(-50%_+_11rem)]",
        "fhd:translate-x-[calc(-50%_+_12rem)]"
      )}>
        <DialogHeader>
          <DialogTitle className={viewOnly ? 'sr-only' : ''}>
            {getDialogTitle()}
          </DialogTitle>
        </DialogHeader>
        <div className="relative aspect-[7/10] w-full rounded-lg overflow-hidden my-4 group">
           {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cardToDisplay.imageUrl}
            alt={`Card ${cardToDisplay.id}`}
            className="object-cover w-full h-full"
          />
          {canNavigate && (
            <>
              <Button
                variant="outline"
                size="icon"
                className="absolute left-2 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-background/30 text-foreground/70 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-background/70 hover:text-foreground focus:opacity-100"
                onClick={() => onNavigate('prev')}
                aria-label={t('previousCardLabel')}
              >
                <ChevronLeft className="h-6 w-6" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="absolute right-2 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-background/30 text-foreground/70 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-background/70 hover:text-foreground focus:opacity-100"
                onClick={() => onNavigate('next')}
                aria-label={t('nextCardLabel')}
              >
                <ChevronRight className="h-6 w-6" />
              </Button>
            </>
          )}
        </div>
        
        {!viewOnly && !isVotingSession && (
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

        {isVotingSession && (
          <DialogFooter>
            <Button 
              className="w-full" 
              onClick={handleVote}
              disabled={isSubmitting || hasVoted || isStoryteller || submittedCardForVote?.playerId === userId}
            >
              {isSubmitting ? <Loader2 className="animate-spin" /> : t('voteButton')}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
