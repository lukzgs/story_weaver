'use client';

import { useState, useEffect, useMemo } from 'react';
import type { Player, SubmittedCard } from '@/lib/types';
import { PromptDisplay } from './prompt-display';
import { DepictaCard } from './depicta-card';
import { Button } from '../ui/button';
import { useLanguage } from '@/context/language-context';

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
  const { t } = useLanguage();

  // Reset revealed state when a new round starts
  useEffect(() => {
    if (submittedCards && submittedCards.length === 0) {
      setRevealed(false);
    }
  }, [submittedCards]);

  // Create a stable, shuffled list of all player IDs. This determines the card order on the table.
  // It only re-shuffles if the player list itself changes (e.g., someone joins/leaves).
  const shuffledPlayerIds = useMemo(() => shuffleArray(players.map(p => p.id)), [players]);

  // Map the submitted cards to the stable shuffled order.
  const orderedSubmittedCards = useMemo(() => {
      if (!submittedCards) return [];
      const cardMap = new Map(submittedCards.map(sc => [sc.playerId, sc]));
      return shuffledPlayerIds
          .map(playerId => cardMap.get(playerId))
          .filter((card): card is SubmittedCard => !!card);
  }, [submittedCards, shuffledPlayerIds]);

  const allPlayersHaveSubmitted = submittedCards?.length === players.length;

  return (
    <div className="flex-1 flex flex-col items-center justify-between gap-4">
      <div className="w-full max-w-2xl">
        <PromptDisplay 
          isStoryteller={amIStoryteller}
          prompt={prompt}
        />
      </div>
      <div className="flex justify-center items-center flex-wrap gap-6 w-full max-w-6xl min-h-[35vh] px-4">
        {orderedSubmittedCards.map(({ card }, index) => (
          <div 
            key={card.id}
            className="w-52 animate-fade-in-card"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <DepictaCard card={card} isFaceDown={!revealed} />
          </div>
        ))}
      </div>
       <div className="h-10">
        {allPlayersHaveSubmitted && (
            <Button onClick={() => setRevealed(!revealed)} disabled={isSpectator}>{revealed ? t('resetRound') : t('revealCards')}</Button>
        )}
       </div>
    </div>
  );
}
