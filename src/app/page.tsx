'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { ThemeToggle } from '@/components/theme-toggle';
import { LanguageToggle } from '@/components/language-toggle';
import { auth } from '@/lib/firebase';
import { signInAnonymously, updateProfile } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ArrowRight, PlusCircle } from 'lucide-react';
import { createGame, joinGame, getGame } from '@/lib/game-service';

export default function Home() {
  const [playerName, setPlayerName] = useState('');
  const [gameCode, setGameCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingAction, setLoadingAction] = useState<'create' | 'join' | null>(null);
  const router = useRouter();
  const { toast } = useToast();
  
  const authenticateAndExecute = async (action: () => Promise<void>) => {
    if (!playerName.trim()) {
      toast({
        variant: "destructive",
        title: "Name required",
        description: "Please enter your name to join or create a game.",
      });
      return;
    }
    setIsLoading(true);
    try {
      let user = auth.currentUser;
      if (!user) {
        const userCredential = await signInAnonymously(auth);
        user = userCredential.user;
      }
      if (user.displayName !== playerName.trim()) {
        await updateProfile(user, {
          displayName: playerName.trim(),
        });
      }
      await action();
    } catch (error: any) {
      console.error("Action failed", error);
      toast({
        variant: "destructive",
        title: "Oh no! Something went wrong.",
        description: error.message || "Could not perform action. Please try again later.",
      });
    } finally {
      setIsLoading(false);
      setLoadingAction(null);
    }
  }

  const handleCreateGame = async () => {
    setLoadingAction('create');
    await authenticateAndExecute(async () => {
      const user = auth.currentUser;
      if (!user) throw new Error("Authentication failed.");
      
      const hostPlayer = { id: user.uid, name: user.displayName || 'Anonymous', score: 0 };
      const gameId = await createGame(hostPlayer);
      router.push(`/lobby/${gameId}`);
    });
  };

  const handleJoinGame = async () => {
    if (!gameCode.trim()) {
      toast({
        variant: "destructive",
        title: "Game Code Required",
        description: "Please enter a game code to join.",
      });
      return;
    }
    setLoadingAction('join');
    await authenticateAndExecute(async () => {
      const user = auth.currentUser;
      if (!user) throw new Error("Authentication failed.");

      const gameExists = await getGame(gameCode.toUpperCase());
      if (!gameExists) {
          throw new Error("Game not found. Check the code and try again.");
      }

      const player = { id: user.uid, name: user.displayName || 'Anonymous', score: 0 };
      await joinGame(gameCode.toUpperCase(), player);
      router.push(`/lobby/${gameCode.toUpperCase()}`);
    });
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background p-4 font-body">
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <LanguageToggle />
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-md bg-card/80 backdrop-blur-md border border-border/20 shadow-2xl">
        <CardHeader className="text-center p-10">
          <h1 className="font-headline text-5xl font-bold text-primary">Depicta</h1>
          <CardDescription className="font-body text-base pt-2 text-muted-foreground/90">A game of creative storytelling and surreal art.</CardDescription>
        </CardHeader>
        <CardContent className="p-10 pt-0">
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-lg font-semibold text-foreground/90">Your Name</Label>
              <Input 
                id="name" 
                placeholder="Enter your name..." 
                className="font-body text-base bg-background/50 border-border/50 placeholder:text-muted-foreground/80"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                aria-label="Player Name"
              />
              <p className="text-xs text-muted-foreground">Your session is anonymous. No personal account needed.</p>
            </div>
            
            <Button onClick={handleCreateGame} className="w-full text-lg" disabled={!playerName.trim() || isLoading}>
                {isLoading && loadingAction === 'create' ? <Loader2 className="animate-spin" /> : <PlusCircle />}
                Create Game
            </Button>

            <div className="flex items-center gap-2">
              <div className="h-px flex-1 bg-border/50" />
              <span className="text-xs text-muted-foreground">OR</span>
              <div className="h-px flex-1 bg-border/50" />
            </div>
            
            <div className="flex w-full items-center gap-2">
                <Input 
                    id="game-code" 
                    placeholder="Enter 4-letter game code..." 
                    className="font-body text-base bg-background/50 border-border/50 placeholder:text-muted-foreground/80"
                    value={gameCode}
                    onChange={(e) => setGameCode(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleJoinGame()}
                />
                <Button onClick={handleJoinGame} disabled={!playerName.trim() || !gameCode.trim() || isLoading}>
                    {isLoading && loadingAction === 'join' ? <Loader2 className="animate-spin" /> : <ArrowRight />}
                    Join Game
                </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
