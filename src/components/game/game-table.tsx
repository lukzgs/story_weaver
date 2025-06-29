'use client';

import { useState } from 'react';
import type { Player, Card as CardType } from '@/lib/types';
import { PromptDisplay } from './prompt-display';
import { DepictaCard } from './depicta-card';
import { Button } from '../ui/button';
import { useLanguage } from '@/context/language-context';

interface GameTableProps {
  storyteller?: Player;
  selectedCardForPrompt: CardType | null;
  amIStoryteller: boolean;
}

const mockPlayedCards: CardType[] = [
  { id: 'p1', imageUrl: 'https://placehold.co/280x400.png', description: 'celestial clockwork' },
  { id: 'p2', imageUrl: 'https://placehold.co/280x400.png', description: 'sea monster' },
  { id: 'p3', imageUrl: 'https://placehold.co/280x400.png', description: 'cloud city' },
  { id: 'p4', imageUrl: 'https://placehold.co/280x400.png', description: 'mechanical bird' },
];

export function GameTable({ storyteller, selectedCardForPrompt, amIStoryteller }: GameTableProps) {
  const [revealed, setRevealed] = useState(false);
  const [playedCards, setPlayedCards] = useState(mockPlayedCards);
  const { t } = useLanguage();
  
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6">
      <div className="w-full max-w-2xl">
        <PromptDisplay 
          isStoryteller={amIStoryteller}
          cardDescription={selectedCardForPrompt?.description || 'a mysterious image'}
        />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-4xl">
        {playedCards.map(card => (
          <div key={card.id}>
            <DepictaCard card={card} isFaceDown={!revealed} />
          </div>
        ))}
      </div>
       <div className="h-10">
        {playedCards.length > 0 && (
            <Button onClick={() => setRevealed(!revealed)}>{revealed ? t('resetRound') : t('revealCards')}</Button>
        )}
       </div>
    </div>
  );
}
