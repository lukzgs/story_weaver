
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

// Helper function to break an array into chunks of a specific size
const chunk = <T,>(arr: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(arr.length / size) }, (v, i) =>
    arr.slice(i * size, i * size + size)
  );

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
  
  // Chunk cards into rows of 4 for the desktop layout
  const cardRows = useMemo(() => chunk(orderedSubmittedCards, 4), [orderedSubmittedCards]);

  // Main container for the game table area
  const desktopViewContainerClasses = cn(
    'hidden md:flex flex-1 flex-col w-full max-w-7xl px-4',
    {
      // Center vertically and horizontally for a single row
      'items-center justify-center': numCards <= 4,
      // Align to top for multiple rows
      'items-center justify-start pt-8': numCards > 4,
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
        <div className="flex flex-col items-center gap-4 md:gap-6 lg:gap-8">
            {cardRows.map((row, rowIndex) => (
                <div key={rowIndex} className="flex justify-center items-center gap-4 md:gap-6 lg:gap-8 flex-nowrap">
                    {row.map(({ card }, cardIndex) => (
                        <div
                            key={card.id}
                            className="animate-fade-in-card w-48 lg:w-52 xl:w-56"
                            style={{ animationDelay: `${(rowIndex * 4 + cardIndex) * 100}ms` }}
                        >
                            <DepictaCard card={card} isFaceDown={!revealed} />
                        </div>
                    ))}
                </div>
            ))}
        </div>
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
