
'use client';

import { useState, useEffect } from 'react';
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
}

export function GameTable({ gameId, storyteller, amIStoryteller, prompt, submittedCards }: GameTableProps) {
  const [revealed, setRevealed] = useState(false);
  const [shuffledCards, setShuffledCards] = useState<SubmittedCard[]>([]);
  const { t } = useLanguage();
  
  useEffect(() => {
    if (submittedCards) {
        // Use a stable shuffle that only runs once per change in submittedCards
        const shuffle = (array: SubmittedCard[]) => {
            const newArray = [...array];
            // Fisher-Yates shuffle algorithm
            for (let i = newArray.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
            }
            return newArray;
        };
        setShuffledCards(shuffle(submittedCards));
    }
  }, [submittedCards]);

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6">
      <div className="w-full max-w-2xl">
        <PromptDisplay 
          isStoryteller={amIStoryteller}
          prompt={prompt}
        />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-4xl min-h-[25vh]">
        {shuffledCards.map(({ card }) => (
          <div key={card.id}>
            <DepictaCard card={card} isFaceDown={!revealed} />
          </div>
        ))}
      </div>
       <div className="h-10">
        {shuffledCards.length > 0 && (
            <Button onClick={() => setRevealed(!revealed)}>{revealed ? t('resetRound') : t('revealCards')}</Button>
        )}
       </div>
    </div>
  );
}
