'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Scoreboard } from '@/components/game/scoreboard';
import { GameTable } from '@/components/game/game-table';
import { PlayerHand } from '@/components/game/player-hand';
import type { Player, Card, Game } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { LanguageToggle } from '../language-toggle';
import { ThemeToggle } from '../theme-toggle';
import { useLanguage } from '@/context/language-context';

const mockHand: Card[] = [
  { id: 'c1', imageUrl: 'https://placehold.co/280x400.png', description: 'celestial clockwork' },
  { id: 'c2', imageUrl: 'https://placehold.co/280x400.png', description: 'whispering forest' },
  { id: 'c3', imageUrl: 'https://placehold.co/280x400.png', description: 'sunken city' },
  { id: 'c4', imageUrl: 'https://placehold.co/280x400.png', description: 'crystal cavern' },
  { id: 'c5', imageUrl: 'https://placehold.co/280x400.png', description: 'flying ship' },
  { id: 'c6', imageUrl: 'https://placehold.co/280x400.png', description: 'moonlit garden' },
];

export default function GameShell({ gameId }: { gameId: string }) {
  const [game, setGame] = useState<Game | null>(null);
  const [hand, setHand] = useState(mockHand);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const router = useRouter();
  const { t } = useLanguage();

  useEffect(() => {
    // Mock game data since Firebase is removed
    const playerName = localStorage.getItem('depicta-playerName') || 'You';
    const players = [
      { id: 'player1-id', name: playerName, score: 10, isStoryteller: true },
      { id: 'player2-id', name: 'Bot Alice', score: 12 },
      { id: 'player3-id', name: 'Bot Bob', score: 8 },
    ];

    const mockGame: Game = {
      id: gameId,
      gameCode: gameId,
      hostId: 'player1-id',
      players: players,
      status: 'playing',
    };
    setGame(mockGame);
  }, [gameId]);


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

  // Assume the current player is the storyteller for mock purposes
  const amIStoryteller = !!game.players.find(p => p.id === 'player1-id' && p.isStoryteller);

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
