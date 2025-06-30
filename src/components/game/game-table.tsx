
'use client';

import { useState, useEffect, useMemo } from 'react';
import type { Player, SubmittedCard } from '@/lib/types';
import { PromptDisplay } from './prompt-display';
import { DepictaCard } from './depicta-card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { cn } from '@/lib/utils';

interface GameTableProps {
  gameId: string;
  storyteller?: Player;
  amIStoryteller: boolean;
  prompt: string | undefined;
  submittedCards: SubmittedCard[] | undefined;
  players: Player[];
  isSpectator: boolean;
}

const shuffleArray = <T,>(array: T[]): T[] => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
};

export function GameTable({ gameId, storyteller, amIStoryteller, prompt, submittedCards, players, isSpectator }: GameTableProps) {
  const [revealed, setRevealed] = useState(false);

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

  // Create a stable, shuffled list of all player IDs. This determines the card order on the table.
  const shuffledPlayerIds = useMemo(() => shuffleArray(players.map(p => p.id)), [players]);

  // Map the submitted cards to the stable shuffled order.
  const orderedSubmittedCards = useMemo(() => {
      if (!submittedCards) return [];
      const cardMap = new Map(submittedCards.map(sc => [sc.playerId, sc]));
      return shuffledPlayerIds
          .map(playerId => cardMap.get(playerId))
          .filter((card): card is SubmittedCard => !!card);
  }, [submittedCards, shuffledPlayerIds]);

  const numCards = orderedSubmittedCards.length;
  
  const tableContainerClasses = cn(
    'hidden w-full max-w-7xl px-4 flex-1',
    {
      // For 1-4 cards, use flexbox to center them perfectly
      'md:flex flex-wrap justify-center items-center gap-4 md:gap-6 lg:gap-8': numCards <= 4,
      // For 5+ cards, use grid to enforce 4 columns and align to top
      'md:grid grid-cols-4 content-start justify-items-center gap-4 md:gap-6 lg:gap-8': numCards > 4,
    }
  );

  // If we have more than 8 cards (2 full rows), they will shrink to fit better.
  const isCrowded = numCards > 8;

  return (
    <div className="flex-1 flex flex-col items-center justify-start gap-4 pt-4">
      <div className="w-full max-w-2xl">
        <PromptDisplay 
          isStoryteller={amIStoryteller}
          prompt={prompt}
        />
      </div>

      {/* Grid for Desktop */}
      <div className={tableContainerClasses}>
        {orderedSubmittedCards.map(({ card }, index) => (
          <div 
            key={card.id}
            className={cn(
                "animate-fade-in-card transition-all duration-300",
                isCrowded 
                    ? 'w-40 lg:w-44 xl:w-48' 
                    : 'w-48 lg:w-52 xl:w-56'
            )}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <DepictaCard card={card} isFaceDown={!revealed} />
          </div>
        ))}
      </div>
      
      {/* Carousel for Mobile */}
      <div className="md:hidden w-full flex-1 flex items-center justify-center">
        <Carousel className="w-full max-w-xs" opts={{ loop: false }}>
            <CarouselContent>
                {orderedSubmittedCards.map(({ card }, index) => (
                    <CarouselItem key={card.id} className="basis-full">
                        <div className="p-1 animate-fade-in-card" style={{ animationDelay: `${index * 100}ms` }}>
                            <DepictaCard card={card} isFaceDown={!revealed} />
                        </div>
                    </CarouselItem>
                ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
        </Carousel>
      </div>

    </div>
  );
}
