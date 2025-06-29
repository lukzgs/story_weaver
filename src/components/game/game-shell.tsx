'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, firestore } from '@/lib/firebase';
import { Scoreboard } from '@/components/game/scoreboard';
import { GameTable } from '@/components/game/game-table';
import { PlayerHand } from '@/components/game/player-hand';
import type { Player, Card, Game } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { LanguageToggle } from '../language-toggle';
import { ThemeToggle } from '../theme-toggle';
import { useToast } from '@/hooks/use-toast';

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
  const [hand, setHand] = useState(mockHand); // TODO: Fetch real hand
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
      } else {
        router.push('/');
      }
    });
    return () => unsubscribeAuth();
  }, [router]);
  
  useEffect(() => {
    if (!currentUser) return; // Wait for user to be authenticated

    const gameRef = doc(firestore, 'games', gameId);
    const unsubscribeGame = onSnapshot(gameRef, (docSnap) => {
        if (docSnap.exists()) {
            const gameData = docSnap.data() as Game;
            setGame(gameData);

            if (gameData.status === 'lobby') {
                router.push(`/lobby/${gameId}`);
            }
        } else {
            toast({
                variant: 'destructive',
                title: 'Game not found',
                description: 'The game session has ended or does not exist.',
            });
            router.push('/');
        }
        setIsLoading(false);
    });

    return () => unsubscribeGame();
  }, [gameId, router, toast, currentUser]);

  const storyteller = game?.players.find(p => p.isStoryteller); // TODO: Set storyteller logic

  const handleLeaveGame = async () => {
    // TODO: Implement logic to remove player from game in Firestore
    try {
      await auth.signOut();
      router.push('/');
    } catch (error) {
      console.error("Failed to sign out:", error);
    }
  };

  if (isLoading || !game) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // TODO: This needs to be updated when real storyteller logic is in place
  const amIStoryteller = !!game.players.find(p => p.id === currentUser?.uid && p.isStoryteller);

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
          Leave Game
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
