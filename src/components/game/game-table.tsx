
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
  
  const isRevealPhase = roundState === 'REVEAL';
  const isVotingPhase = roundState === 'VOTING';
  const shouldShowOwnerInfo = isRevealPhase || (amIStoryteller && isVotingPhase && storytellerSeesAll);
  const shouldShowVotesOnTable = isRevealPhase || (amIStoryteller && isVotingPhase && storytellerSeesAll);
  const hasPlayerClickedReady = readyForNextRound?.includes(userId);

  const renderCard = (submittedCard: SubmittedCard, index: number, view: 'desktop' | 'mobile-carousel' | 'mobile-scroll' | 'mobile-grid') => {
      const isClickable = revealed;
      const votesForThisCard = shouldShowVotesOnTable ? votes?.filter(v => v.votedCardPlayerId === submittedCard.playerId) || [] : [];
      const owner = players.find(p => p.id === submittedCard.playerId);
      const isStorytellerCard = shouldShowOwnerInfo && storyteller?.id === owner?.id;

      const desktopCardWidth = "w-[clamp(12rem,18vw,20rem)]";

      let cardContainerClasses = "";
      switch(view) {
          case 'desktop': cardContainerClasses = desktopCardWidth; break;
          case 'mobile-carousel': cardContainerClasses = 'w-[85%]'; break;
          case 'mobile-scroll': cardContainerClasses = 'w-[45vw] flex-shrink-0'; break;
          case 'mobile-grid': cardContainerClasses = 'w-full flex-shrink-0'; break;
      }
      
      return (
        <div key={submittedCard.card.id} className="flex flex-col items-center gap-2">
            {shouldShowOwnerInfo && owner ? (
                <div className="flex h-8 items-center justify-center gap-2 font-bold text-foreground text-center text-[clamp(0.875rem,1.5vw,1.125rem)]">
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

            <div className={cardContainerClasses}>
                <DepictaCard 
                    card={submittedCard.card} 
                    isFaceDown={!revealed}
                    className={cn(
                      "animate-fade-in-card w-full",
                      isClickable && "cursor-pointer transition-transform hover:scale-105",
                      isStorytellerCard && "ring-2 ring-primary"
                    )}
                    style={{ animationDelay: `${index * 100}ms` }}
                    onClick={isClickable ? () => onCardClick(submittedCard) : undefined}
                />
            </div>

            {shouldShowVotesOnTable && (
              <div className="flex flex-wrap justify-center items-center gap-1 h-auto mt-1 w-full">
                  <TooltipProvider>
                  {votesForThisCard.map(vote => {
                      const voter = players.find(p => p.id === vote.voterId);
                      return (
                          voter && (
                          <Tooltip key={vote.voterId}>
                              <TooltipTrigger asChild>
                                  <Avatar className="size-[clamp(1.5rem,3vw,2rem)] border border-ring">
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
      );
  };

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

      {/* Desktop View */}
      <div className="hidden md:flex flex-1 flex-col items-center justify-start pt-8 w-full">
          <div className="flex justify-center items-start gap-x-[2vw] gap-y-8 flex-wrap">
              {submittedCards.map((card, index) => renderCard(card, index, 'desktop'))}
          </div>
      </div>
      
      {/* Mobile Views */}
      <div className="md:hidden w-full flex-1 flex items-center justify-center">
        {tableViewMode === 'carousel' ? (
          <Carousel className="w-full max-w-xs" opts={{ loop: false }}>
              <CarouselContent>
                  {submittedCards.map((card, index) => (
                      <CarouselItem key={card.card.id} className="basis-full">
                        <div className="p-1 flex justify-center">
                            {renderCard(card, index, 'mobile-carousel')}
                        </div>
                      </CarouselItem>
                    )
                  )}
              </CarouselContent>
              <CarouselPrevious />
              <CarouselNext />
          </Carousel>
        ) : tableViewMode === 'scroll' ? (
          <div className="w-full overflow-x-auto">
            <div className="flex flex-nowrap gap-4 px-4 pb-4">
              {submittedCards.map((card, index) => renderCard(card, index, 'mobile-scroll'))}
            </div>
          </div>
        ) : (
          <div className="w-full h-full overflow-y-auto">
            <div className="grid grid-cols-2 gap-4 p-4">
              {submittedCards.map((card, index) => renderCard(card, index, 'mobile-grid'))}
            </div>
          </div>
        )}
      </div>

      {isRevealPhase && (
        <div className="mt-8 flex flex-col items-center gap-4 animate-fade-in">
            <div className="p-4 bg-card rounded-lg shadow-lg text-center">
                <h3 className="font-headline text-primary text-[clamp(1.5rem,3vw,2.25rem)]">{t('roundOverTitle')}</h3>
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
