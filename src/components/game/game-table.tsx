
'use client';

import { useState, useEffect, useMemo } from 'react';
import type { Player, SubmittedCard, Game, Vote } from '@/lib/types';
import { PromptDisplay } from './prompt-display';
import { DepictaCard } from './depicta-card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useLanguage } from '@/context/language-context';


interface GameTableProps {
  gameId: string;
  storyteller?: Player;
  amIStoryteller: boolean;
  prompt: string | undefined;
  submittedCards: SubmittedCard[] | undefined;
  players: Player[];
  isSpectator: boolean;
  roundState?: Game['roundState'];
  userId: string;
  onCardClick: (card: SubmittedCard) => void;
  hasVoted: boolean;
  votes: Vote[] | undefined;
  onPlayerReady: () => void;
  isSettingReady: boolean;
  readyForNextRound: string[] | undefined;
}

const shuffleArray = <T,>(array: T[]): T[] => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
};

// Helper function to break an array into chunks of a specific size
const chunk = <T,>(arr: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(arr.length / size) }, (v, i) =>
    arr.slice(i * size, i * size + size)
  );

export function GameTable({ 
  gameId, 
  storyteller, 
  amIStoryteller, 
  prompt, 
  submittedCards, 
  players, 
  isSpectator,
  roundState,
  userId,
  onCardClick,
  hasVoted,
  votes,
  onPlayerReady,
  isSettingReady,
  readyForNextRound,
}: GameTableProps) {
  const [revealed, setRevealed] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    const allPlayersHaveSubmitted = submittedCards && players && submittedCards.length === players.length && players.length > 0;

    if (allPlayersHaveSubmitted) {
      // Add a short delay for suspense before revealing
      const timer = setTimeout(() => setRevealed(true), 1500);
      return () => clearTimeout(timer);
    } else {
      // Reset for the next round
      setRevealed(false);
    }
  }, [submittedCards, players]);

  // Create a stable key from player IDs. This key only changes if players join or leave.
  const playerIdsKey = useMemo(() => players.map(p => p.id).sort().join(','), [players]);

  // Create a stable, shuffled list of all player IDs. This determines the card order on the table.
  // By using playerIdsKey, this only runs once per unique set of players, not on every game state update.
  const shuffledPlayerIds = useMemo(() => {
    if (!players || players.length === 0) return [];
    return shuffleArray(players.map(p => p.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerIdsKey]);

  // Map the submitted cards to the stable shuffled order. This order will not change during the voting phase.
  const orderedSubmittedCards = useMemo(() => {
      if (!submittedCards) return [];
      const cardMap = new Map(submittedCards.map(sc => [sc.playerId, sc]));
      return shuffledPlayerIds
          .map(playerId => cardMap.get(playerId))
          .filter((card): card is SubmittedCard => !!card);
  }, [submittedCards, shuffledPlayerIds]);
  
  // Chunk cards into rows of 4 for the desktop layout
  const cardRows = useMemo(() => chunk(orderedSubmittedCards, 4), [orderedSubmittedCards]);

  const isVotingPhase = roundState === 'VOTING';
  const isRevealPhase = roundState === 'REVEAL';
  const canPlayerVote = !amIStoryteller && !hasVoted && !isSpectator;
  const hasPlayerClickedReady = readyForNextRound?.includes(userId);


  // Main container for the game table area
  const desktopViewContainerClasses = cn(
    'hidden md:flex flex-1 flex-col w-full max-w-7xl px-4',
    {
      // Center vertically and horizontally for a single row
      'items-center justify-center': cardRows.length <= 1 && !isRevealPhase,
      // Align to top for multiple rows
      'items-center justify-start pt-8': cardRows.length > 1 || isRevealPhase,
    }
  );

  return (
    <div className="flex-1 flex flex-col items-center justify-start gap-4 pt-4">
      <div className="w-full max-w-2xl">
        <PromptDisplay 
          isStoryteller={amIStoryteller}
          prompt={prompt}
        />
      </div>

      {/* Desktop View with new row logic */}
      <div className={desktopViewContainerClasses}>
        <div className="flex flex-col items-center gap-8">
            {cardRows.map((row, rowIndex) => (
                <div key={rowIndex} className="flex justify-center items-start gap-4 md:gap-6 lg:gap-8 flex-nowrap">
                    {row.map((submittedCard, cardIndex) => {
                      const isMyCard = submittedCard.playerId === userId;
                      const isClickableForPlayer = isVotingPhase && canPlayerVote && !isMyCard;
                      const isClickableForStoryteller = amIStoryteller && revealed;
                      const isClickable = isClickableForPlayer || isClickableForStoryteller;
                      const votesForThisCard = isRevealPhase ? votes?.filter(v => v.votedCardPlayerId === submittedCard.playerId) || [] : [];
                      const owner = players.find(p => p.id === submittedCard.playerId);

                      return (
                        <div key={submittedCard.card.id} className="flex flex-col items-center gap-2">
                          {isRevealPhase && owner && (
                            <p className="font-bold text-foreground truncate w-48 lg:w-52 xl:w-56 text-center" title={owner.name}>
                              {owner.name}
                            </p>
                          )}
                          <DepictaCard 
                              card={submittedCard.card} 
                              isFaceDown={!revealed}
                              className={cn(
                                "animate-fade-in-card w-48 lg:w-52 xl:w-56",
                                isClickable && "cursor-pointer transition-transform duration-200 hover:scale-105"
                              )}
                              style={{ animationDelay: `${(rowIndex * 4 + cardIndex) * 100}ms` }}
                              onClick={isClickable ? () => onCardClick(submittedCard) : undefined}
                          />
                          {isRevealPhase && (
                            <div className="flex justify-center items-center space-x-[-10px] h-8 mt-1">
                                <TooltipProvider>
                                {votesForThisCard.map(vote => {
                                    const voter = players.find(p => p.id === vote.voterId);
                                    return (
                                        voter && (
                                        <Tooltip key={vote.voterId}>
                                            <TooltipTrigger asChild>
                                                <Avatar className="h-8 w-8 border-2 border-background">
                                                    <AvatarFallback className={cn("text-primary-foreground", voter.avatarColor)}>{voter.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                                                </Avatar>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>{voter.name}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                        )
                                    );
                                })}
                                </TooltipProvider>
                            </div>
                          )}
                        </div>
                      )
                    })}
                </div>
            ))}
        </div>
      </div>
      
      {/* Carousel for Mobile */}
      <div className="md:hidden w-full flex-1 flex items-center justify-center">
        <Carousel className="w-full max-w-xs" opts={{ loop: false }}>
            <CarouselContent>
                {orderedSubmittedCards.map((submittedCard, index) => {
                  const isMyCard = submittedCard.playerId === userId;
                  const isClickableForPlayer = isVotingPhase && canPlayerVote && !isMyCard;
                  const isClickableForStoryteller = amIStoryteller && revealed;
                  const isClickable = isClickableForPlayer || isClickableForStoryteller;
                  const votesForThisCard = isRevealPhase ? votes?.filter(v => v.votedCardPlayerId === submittedCard.playerId) || [] : [];
                  const owner = players.find(p => p.id === submittedCard.playerId);
                  
                  return (
                    <CarouselItem key={submittedCard.card.id} className="basis-full">
                      <div className="flex flex-col items-center gap-2 p-1">
                        {isRevealPhase && owner && (
                          <p className="font-bold text-foreground text-center truncate w-[80%]" title={owner.name}>
                            {owner.name}
                          </p>
                        )}
                        <DepictaCard 
                            card={submittedCard.card} 
                            isFaceDown={!revealed} 
                            className={cn(
                              "animate-fade-in-card w-[80%]",
                              isClickable && "cursor-pointer"
                            )}
                            style={{ animationDelay: `${index * 100}ms` }}
                            onClick={isClickable ? () => onCardClick(submittedCard) : undefined}
                        />
                        {isRevealPhase && (
                           <div className="flex justify-center items-center space-x-[-10px] h-8 mt-1">
                                <TooltipProvider>
                                {votesForThisCard.map(vote => {
                                    const voter = players.find(p => p.id === vote.voterId);
                                    return (
                                        voter && (
                                        <Tooltip key={vote.voterId}>
                                            <TooltipTrigger asChild>
                                                <Avatar className="h-8 w-8 border-2 border-background">
                                                    <AvatarFallback className={cn("text-primary-foreground", voter.avatarColor)}>{voter.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                                                </Avatar>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>{voter.name}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                        )
                                    );
                                })}
                                </TooltipProvider>
                            </div>
                        )}
                      </div>
                    </CarouselItem>
                  )
                })}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
        </Carousel>
      </div>

      {isRevealPhase && (
        <div className="mt-8 flex flex-col items-center gap-4 animate-fade-in">
            <div className="p-4 bg-card rounded-lg shadow-lg text-center">
                <h3 className="text-2xl font-headline text-primary">Round Over!</h3>
                <p className="text-muted-foreground">Scores have been updated. Ready for the next round?</p>
            </div>
            <Button onClick={onPlayerReady} disabled={isSettingReady || hasPlayerClickedReady} size="lg">
                {isSettingReady ? <Loader2 className="animate-spin" /> : (hasPlayerClickedReady ? t('waitingForOthersButton') : t('readyForNextRoundButton'))}
            </Button>
        </div>
      )}

    </div>
  );
}
