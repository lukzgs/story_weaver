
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
import { Loader2 } from 'lucide-react';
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
        title: 'Error',
        description: 'Could not submit your card.',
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
        description: "Your vote has been submitted!",
      });
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Error Voting',
        description: error instanceof Error ? error.message : "Could not submit your vote.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const cardToDisplay = isVotingSession ? submittedCardForVote?.card : card;

  if (!cardToDisplay) return null;

  const getDialogTitle = () => {
    if (viewOnly) return t('yourCard');
    if (isVotingSession) return "Vote for this card";
    if (isStoryteller) return t('storytellerCard');
    return t('yourCard');
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className={cn(
        "max-w-md p-4",
        // On md screens and up, adjust centering to account for the sidebar.
        // The logic is: left = 50vw + (SidebarWidth / 2)
        // Sidebar widths: md:16rem, lg:18rem, xl:20rem, 2xl:22rem, fhd:24rem
        "md:left-[calc(50vw_+_8rem)]",
        "lg:left-[calc(50vw_+_9rem)]",
        "xl:left-[calc(50vw_+_10rem)]",
        "2xl:left-[calc(50vw_+_11rem)]",
        "fhd:left-[calc(50vw_+_12rem)]"
      )}>
        <DialogHeader>
          <DialogTitle className={viewOnly ? 'sr-only' : ''}>
            {getDialogTitle()}
          </DialogTitle>
        </DialogHeader>
        <div className="relative aspect-[7/10] w-full rounded-lg overflow-hidden my-4">
           {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cardToDisplay.imageUrl}
            alt={`Card ${cardToDisplay.id}`}
            className="object-cover w-full h-full"
          />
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
              {isSubmitting ? <Loader2 className="animate-spin" /> : "Vote for this Card"}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
