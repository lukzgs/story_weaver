
'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Scoreboard } from '@/components/game/scoreboard';
import { GameTable } from '@/components/game/game-table';
import { PlayerHand } from '@/components/game/player-hand';
import type { Player, Card, Game } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { LanguageToggle } from '../../components/language-toggle';
import { ThemeToggle } from '../../components/theme-toggle';
import { useLanguage } from '@/context/language-context';

const mockPlayers: Player[] = [
    { id: '1', name: 'Alice', score: 10, isStoryteller: true },
    { id: '2', name: 'Bob', score: 12 },
    { id: '3', name: 'Charlie', score: 8 },
    { id: '4', name: 'Diana', score: 15 },
];

const mockGame: Game = {
    id: 'mock-game',
    hostId: '1',
    players: mockPlayers,
    status: 'playing',
    gameCode: 'MOCK'
}

const mockHand: Card[] = [
  { id: 'c1', imageUrl: 'https://placehold.co/280x400.png', description: 'celestial clockwork' },
  { id: 'c2', imageUrl: 'https://placehold.co/280x400.png', description: 'whispering forest' },
  { id: 'c3', imageUrl: 'https://placehold.co/280x400.png', description: 'sunken city' },
  { id: 'c4', imageUrl: 'https://placehold.co/280x400.png', description: 'crystal cavern' },
  { id: 'c5', imageUrl: 'https://placehold.co/280x400.png', description: 'flying ship' },
  { id: 'c6', imageUrl: 'https://placehold.co/280x400.png', description: 'moonlit garden' },
];

export default function GameShell({ gameId }: { gameId: string }) {
  const [game, setGame] = useState<Game | null>(mockGame);
  const [hand, setHand] = useState(mockHand);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const router = useRouter();
  const { t } = useLanguage();
  
  // Mock user, assuming user ID is '1' (Alice, the host)
  const mockUserId = '1';

  const storyteller = game?.players.find(p => p.isStoryteller);

  const handleLeaveGame = async () => {
    router.push('/');
  };

  if (!game) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const amIStoryteller = !!game.players.find(p => p.id === mockUserId && p.isStoryteller);

  return (
    <div className="flex h-screen w-full bg-background font-body overflow-hidden">
      <Scoreboard players={game.players} />
      <main className="relative flex flex-1 flex-col p-4 md:p-6 lg:p-8 gap-4">
        <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
          <LanguageToggle />
          <ThemeToggle />
        </div>
        <Button variant="outline" size="sm" className="absolute top-4 left-4 z-10" onClick={handleLeaveGame}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t('leaveGameButton')}
        </Button>
        <GameTable 
          storyteller={storyteller}
          selectedCardForPrompt={selectedCard}
          amIStoryteller={amIStoryteller}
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
