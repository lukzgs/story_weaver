'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Scoreboard } from '@/components/game/scoreboard';
import { GameTable } from '@/components/game/game-table';
import { PlayerHand } from '@/components/game/player-hand';
import type { Player, Card } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { LanguageToggle } from '../language-toggle';
import { ThemeToggle } from '../theme-toggle';

const mockHand: Card[] = [
  { id: 'c1', imageUrl: 'https://placehold.co/280x400.png', description: 'celestial clockwork' },
  { id: 'c2', imageUrl: 'https://placehold.co/280x400.png', description: 'whispering forest' },
  { id: 'c3', imageUrl: 'https://placehold.co/280x400.png', description: 'sunken city' },
  { id: 'c4', imageUrl: 'https://placehold.co/280x400.png', description: 'crystal cavern' },
  { id: 'c5', imageUrl: 'https://placehold.co/280x400.png', description: 'flying ship' },
  { id: 'c6', imageUrl: 'https://placehold.co/280x400.png', description: 'moonlit garden' },
];

export default function GameShell() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [hand, setHand] = useState(mockHand);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
        // For now, we'll create a player for the current user and add some bots.
        // This will be replaced with real-time database logic later.
        const me: Player = { id: user.uid, name: user.displayName || 'Anonymous', score: 0, isStoryteller: true };
        const bots: Player[] = [
          { id: 'bot2', name: 'Bastian', score: 9 },
          { id: 'bot3', name: 'Cora', score: 15 },
          { id: 'bot4', name: 'Dorian', score: 8 },
        ];
        setPlayers([me, ...bots]);
      } else {
        // If no user is signed in, redirect to the home page.
        router.push('/');
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  const storyteller = players.find(p => p.isStoryteller);

  const handleLeaveGame = async () => {
    try {
      await auth.signOut();
      // The onAuthStateChanged listener will handle the redirect.
    } catch (error) {
      console.error("Failed to sign out:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-background font-body overflow-hidden">
      <Scoreboard players={players} />
      <main className="relative flex flex-1 flex-col p-4 md:p-6 lg:p-8 gap-4">
        <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
          <LanguageToggle />
          <ThemeToggle />
        </div>
        <Button variant="outline" size="sm" className="absolute top-4 left-4 z-10" onClick={handleLeaveGame}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Sair do Jogo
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
