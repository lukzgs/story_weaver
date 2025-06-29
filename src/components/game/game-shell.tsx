'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Scoreboard } from '@/components/game/scoreboard';
import { GameTable } from '@/components/game/game-table';
import { PlayerHand } from '@/components/game/player-hand';
import type { Player, Card } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { LanguageToggle } from '../language-toggle';
import { ThemeToggle } from '../theme-toggle';

const mockPlayers: Player[] = [
  { id: '1', name: 'Aeliana', score: 12, isStoryteller: true },
  { id: '2', name: 'Bastian', score: 9 },
  { id: '3', name: 'Cora', score: 15 },
  { id: '4', name: 'Dorian', score: 8 },
];

const mockHand: Card[] = [
  { id: 'c1', imageUrl: 'https://placehold.co/280x400.png', description: 'celestial clockwork' },
  { id: 'c2', imageUrl: 'https://placehold.co/280x400.png', description: 'whispering forest' },
  { id: 'c3', imageUrl: 'https://placehold.co/280x400.png', description: 'sunken city' },
  { id: 'c4', imageUrl: 'https://placehold.co/280x400.png', description: 'crystal cavern' },
  { id: 'c5', imageUrl: 'https://placehold.co/280x400.png', description: 'flying ship' },
  { id: 'c6', imageUrl: 'https://placehold.co/280x400.png', description: 'moonlit garden' },
];

export default function GameShell() {
  const [players, setPlayers] = useState(mockPlayers);
  const [hand, setHand] = useState(mockHand);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  const storyteller = players.find(p => p.isStoryteller);

  return (
    <div className="flex h-screen w-full bg-background font-body overflow-hidden">
      <Scoreboard players={players} />
      <main className="relative flex flex-1 flex-col p-4 md:p-6 lg:p-8 gap-4">
        <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
          <LanguageToggle />
          <ThemeToggle />
        </div>
        <Button asChild variant="outline" size="sm" className="absolute top-4 left-4 z-10">
            <Link href="/">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Sair do Jogo
            </Link>
        </Button>
        <GameTable 
          storyteller={storyteller}
          selectedCardForPrompt={selectedCard}
        />
        <PlayerHand 
          cards={hand}
          selectedCard={selectedCard}
          onSelectCard={setSelectedCard}
        />
      </main>
    </div>
  );
}
