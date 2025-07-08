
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
import { Loader2, LayoutGrid, Layers, GanttChart, BookOpen } from 'lucide-react';
import { useLanguage } from '@/context/language-context';


interface GameTableProps {
  gameId: string;
  storyteller?: Player;
  amIStoryteller: boolean;
  prompt: string | undefined;
  submittedCards: SubmittedCard[];
  players: Player[];
  isSpectator: boolean;
  roundState?: Game['roundState'];
  roundPoints?: { [playerId: string]: number };
  userId: string;
  onCardClick: (card: SubmittedCard) => void;
  hasVoted: boolean;
  votes: Vote[] | undefined;
  onPlayerReady: () => void;
  isSettingReady: boolean;
  readyForNextRound: string[] | undefined;
  tableViewMode: 'carousel' | 'scroll' | 'grid';
  onTableViewModeChange: () => void;
  storytellerSeesAll: boolean;
}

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
  roundPoints,
  userId,
  onCardClick,
  hasVoted,
  votes,
  onPlayerReady,
  isSettingReady,
  readyForNextRound,
  tableViewMode,
  onTableViewModeChange,
  storytellerSeesAll,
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
  
  // Chunk cards into rows of 4 for the desktop layout
  const cardRows = useMemo(() => chunk(submittedCards, 4), [submittedCards]);

  const isRevealPhase = roundState === 'REVEAL';
  const shouldShowOwnerInfo = isRevealPhase || (amIStoryteller && roundState === 'VOTING' && storytellerSeesAll);
  const hasPlayerClickedReady = readyForNextRound?.includes(userId);
  const shouldShowVotes = isRevealPhase || (amIStoryteller && roundState === 'VOTING');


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
      <div className="w-full max-w-2xl relative">
        <PromptDisplay 
          isStoryteller={amIStoryteller}
          prompt={prompt}
        />
        <div className="md:hidden absolute top-1 right-1">
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={onTableViewModeChange}
                        >
                            {tableViewMode === 'carousel' && <GanttChart className="h-4 w-4" />}
                            {tableViewMode === 'scroll' && <LayoutGrid className="h-4 w-4" />}
                            {tableViewMode === 'grid' && <Layers className="h-4 w-4" />}
                            <span className="sr-only">{t('toggleTableView')}</span>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        {tableViewMode === 'carousel' && <p>{t('scrollView')}</p>}
                        {tableViewMode === 'scroll' && <p>{t('gridView')}</p>}
                        {tableViewMode === 'grid' && <p>{t('carouselView')}</p>}
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        </div>
      </div>

      {/* Desktop View with new row logic */}
      <div className={desktopViewContainerClasses}>
        <div className="flex flex-col items-center gap-8">
            {cardRows.map((row, rowIndex) => (
                <div key={rowIndex} className="flex justify-center items-start gap-4 md:gap-6 lg:gap-8 flex-nowrap">
                    {row.map((submittedCard, cardIndex) => {
                      const isClickable = revealed;
                      const votesForThisCard = shouldShowVotes ? votes?.filter(v => v.votedCardPlayerId === submittedCard.playerId) || [] : [];
                      const owner = players.find(p => p.id === submittedCard.playerId);
                      const isStorytellerCard = shouldShowOwnerInfo && storyteller?.id === owner?.id;

                      return (
                        <div key={submittedCard.card.id} className="flex flex-col items-center gap-2">
                          {shouldShowOwnerInfo && owner ? (
                                <div className="flex h-8 items-center justify-center gap-2 font-bold text-foreground text-center">
                                    {isStorytellerCard && (
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger>
                                                    <BookOpen className="h-5 w-5 text-primary" />
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>{t('storytellerCard')}</p>
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    )}
                                    <p className="truncate" title={owner.name}>{owner.name}</p>
                                    {(roundPoints?.[owner.id] ?? 0) > 0 && (
                                        <span className="text-green-500 animate-fade-in">+{roundPoints?.[owner.id]}</span>
                                    )}
                                </div>
                            ) : (
                                <div className="h-8" />
                            )}
                          <DepictaCard 
                              card={submittedCard.card} 
                              isFaceDown={!revealed}
                              className={cn(
                                "animate-fade-in-card w-64 lg:w-72 xl:w-80",
                                isClickable && "cursor-pointer transition-transform hover:scale-105",
                                isStorytellerCard && "ring-2 ring-primary"
                              )}
                              style={{ animationDelay: `${(rowIndex * 4 + cardIndex) * 100}ms` }}
                              onClick={isClickable ? () => onCardClick(submittedCard) : undefined}
                          />
                          {shouldShowVotes && (
                            <div className="flex flex-wrap justify-center items-center gap-1 h-auto mt-1 w-64 lg:w-72 xl:w-80">
                                <TooltipProvider>
                                {votesForThisCard.map(vote => {
                                    const voter = players.find(p => p.id === vote.voterId);
                                    return (
                                        voter && (
                                        <Tooltip key={vote.voterId}>
                                            <TooltipTrigger asChild>
                                                <Avatar className="h-8 w-8 border border-ring">
                                                    <AvatarFallback className={cn("text-card-foreground", voter.avatarColor)}>{voter.name.substring(0, 2).toUpperCase()}</AvatarFallback>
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
      
      {/* Mobile Views */}
      <div className="md:hidden w-full flex-1 flex items-center justify-center">
        {tableViewMode === 'carousel' ? (
          <Carousel className="w-full max-w-xs" opts={{ loop: false }}>
              <CarouselContent>
                  {submittedCards.map((submittedCard, index) => {
                    const isClickable = revealed;
                    const votesForThisCard = shouldShowVotes ? votes?.filter(v => v.votedCardPlayerId === submittedCard.playerId) || [] : [];
                    const owner = players.find(p => p.id === submittedCard.playerId);
                    const isStorytellerCard = shouldShowOwnerInfo && storyteller?.id === owner?.id;
                    
                    return (
                      <CarouselItem key={submittedCard.card.id} className="basis-full">
                        <div className="flex flex-col items-center gap-2 p-1">
                           {shouldShowOwnerInfo && owner ? (
                                <div className="flex h-8 w-[85%] items-center justify-center gap-2 font-bold text-foreground text-center">
                                    {isStorytellerCard && (
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger>
                                                    <BookOpen className="h-5 w-5 text-primary" />
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>{t('storytellerCard')}</p>
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    )}
                                    <p className="truncate" title={owner.name}>{owner.name}</p>
                                    {(roundPoints?.[owner.id] ?? 0) > 0 && (
                                        <span className="text-green-500 animate-fade-in">+{roundPoints?.[owner.id]}</span>
                                    )}
                                </div>
                            ) : (
                                <div className="h-8" />
                            )}
                          <DepictaCard 
                              card={submittedCard.card} 
                              isFaceDown={!revealed} 
                              className={cn(
                                "animate-fade-in-card w-[85%]", 
                                isClickable && "cursor-pointer",
                                isStorytellerCard && "ring-2 ring-primary"
                                )}
                              style={{ animationDelay: `${index * 100}ms` }}
                              onClick={isClickable ? () => onCardClick(submittedCard) : undefined}
                          />
                          {shouldShowVotes && (
                            <div className="flex flex-wrap justify-center items-center gap-1 h-auto mt-1 w-[85%]">
                                  <TooltipProvider>
                                  {votesForThisCard.map(vote => {
                                      const voter = players.find(p => p.id === vote.voterId);
                                      return (
                                          voter && (
                                          <Tooltip key={vote.voterId}>
                                              <TooltipTrigger asChild>
                                                  <Avatar className="h-8 w-8 border border-ring">
                                                      <AvatarFallback className={cn("text-card-foreground", voter.avatarColor)}>{voter.name.substring(0, 2).toUpperCase()}</AvatarFallback>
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
        ) : tableViewMode === 'scroll' ? (
          <div className="w-full overflow-x-auto">
            <div className="flex flex-nowrap gap-4 px-4 pb-4">
              {submittedCards.map((submittedCard, index) => {
                  const isClickable = revealed;
                  const votesForThisCard = shouldShowVotes ? votes?.filter(v => v.votedCardPlayerId === submittedCard.playerId) || [] : [];
                  const owner = players.find(p => p.id === submittedCard.playerId);
                  const isStorytellerCard = shouldShowOwnerInfo && storyteller?.id === owner?.id;

                  return (
                    <div key={submittedCard.card.id} className="w-52 flex-shrink-0">
                      <div className="flex flex-col items-center gap-2 p-1">
                          {shouldShowOwnerInfo && owner ? (
                                <div className="flex h-8 w-full items-center justify-center gap-2 font-bold text-foreground text-center">
                                    {isStorytellerCard && (
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger>
                                                    <BookOpen className="h-5 w-5 text-primary" />
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>{t('storytellerCard')}</p>
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    )}
                                    <p className="truncate" title={owner.name}>{owner.name}</p>
                                    {(roundPoints?.[owner.id] ?? 0) > 0 && (
                                        <span className="text-green-500 animate-fade-in">+{roundPoints?.[owner.id]}</span>
                                    )}
                                </div>
                            ) : (
                                <div className="h-8" />
                            )}
                          <DepictaCard
                              card={submittedCard.card}
                              isFaceDown={!revealed}
                              className={cn(
                                "animate-fade-in-card w-full", 
                                isClickable && "cursor-pointer",
                                isStorytellerCard && "ring-2 ring-primary"
                                )}
                              style={{ animationDelay: `${index * 100}ms` }}
                              onClick={isClickable ? () => onCardClick(submittedCard) : undefined}
                          />
                          {shouldShowVotes && (
                              <div className="flex flex-wrap justify-center items-center gap-1 h-auto mt-1 w-full">
                                  <TooltipProvider>
                                      {votesForThisCard.map(vote => {
                                          const voter = players.find(p => p.id === vote.voterId);
                                          return (
                                              voter && (
                                                  <Tooltip key={vote.voterId}>
                                                      <TooltipTrigger asChild>
                                                          <Avatar className="h-8 w-8 border border-ring">
                                                              <AvatarFallback className={cn("text-card-foreground", voter.avatarColor)}>{voter.name.substring(0, 2).toUpperCase()}</AvatarFallback>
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
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="w-full h-full overflow-y-auto">
            <div className="grid grid-cols-2 gap-4 p-4">
              {submittedCards.map((submittedCard, index) => {
                  const isClickable = revealed;
                  const votesForThisCard = shouldShowVotes ? votes?.filter(v => v.votedCardPlayerId === submittedCard.playerId) || [] : [];
                  const owner = players.find(p => p.id === submittedCard.playerId);
                  const isStorytellerCard = shouldShowOwnerInfo && storyteller?.id === owner?.id;
                  return (
                    <div key={submittedCard.card.id} className="w-full flex-shrink-0">
                      <div className="flex flex-col items-center gap-2">
                          {shouldShowOwnerInfo && owner ? (
                                <div className="flex h-8 w-full items-center justify-center gap-2 font-bold text-foreground text-center">
                                    {isStorytellerCard && (
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger>
                                                    <BookOpen className="h-5 w-5 text-primary" />
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>{t('storytellerCard')}</p>
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    )}
                                    <p className="truncate" title={owner.name}>{owner.name}</p>
                                    {(roundPoints?.[owner.id] ?? 0) > 0 && (
                                        <span className="text-green-500 animate-fade-in">+{roundPoints?.[owner.id]}</span>
                                    )}
                                </div>
                            ) : (
                                <div className="h-8" />
                            )}
                          <DepictaCard
                              card={submittedCard.card}
                              isFaceDown={!revealed}
                              className={cn(
                                "animate-fade-in-card w-full", 
                                isClickable && "cursor-pointer",
                                isStorytellerCard && "ring-2 ring-primary"
                                )}
                              style={{ animationDelay: `${index * 100}ms` }}
                              onClick={isClickable ? () => onCardClick(submittedCard) : undefined}
                          />
                          {shouldShowVotes && (
                              <div className="flex flex-wrap justify-center items-center gap-1 h-auto mt-1 w-full">
                                  <TooltipProvider>
                                      {votesForThisCard.map(vote => {
                                          const voter = players.find(p => p.id === vote.voterId);
                                          return (
                                              voter && (
                                                  <Tooltip key={vote.voterId}>
                                                      <TooltipTrigger asChild>
                                                          <Avatar className="h-8 w-8 border border-ring">
                                                              <AvatarFallback className={cn("text-card-foreground", voter.avatarColor)}>{voter.name.substring(0, 2).toUpperCase()}</AvatarFallback>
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
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {isRevealPhase && (
        <div className="mt-8 flex flex-col items-center gap-4 animate-fade-in">
            <div className="p-4 bg-card rounded-lg shadow-lg text-center">
                <h3 className="text-2xl font-headline text-primary">{t('roundOverTitle')}</h3>
                <p className="text-muted-foreground">{t('roundOverDescription')}</p>
            </div>
            {!isSpectator && (
                <Button onClick={onPlayerReady} disabled={isSettingReady || hasPlayerClickedReady} size="lg">
                    {isSettingReady ? <Loader2 className="animate-spin" /> : (hasPlayerClickedReady ? t('waitingForOthersButton') : t('readyForNextRoundButton'))}
                </Button>
            )}
        </div>
      )}

    </div>
  );
}
