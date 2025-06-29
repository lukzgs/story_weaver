'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { ThemeToggle } from '@/components/theme-toggle';
import { LanguageToggle } from '@/components/language-toggle';
import { auth } from '@/lib/firebase';
import { signInAnonymously, updateProfile } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { createGame, joinGame, getGame } from '@/lib/game-service';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// Component for whimsical floating shapes
const FloatingShape = ({ className, animationDelay }: { className: string; animationDelay?: string }) => (
  <div
    className={`absolute rounded-full bg-accent/20 blur-2xl -z-10 animate-blob ${className}`}
    style={{ animationDelay }}
  />
);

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

      <FloatingShape className="w-64 h-64 top-10 left-10" />
      <FloatingShape className="w-72 h-72 top-1/2 right-10" animationDelay="2s" />
      <FloatingShape className="w-56 h-56 bottom-10 left-1/4" animationDelay="4s" />

      <Card className="w-full max-w-md shadow-2xl backdrop-blur-sm bg-card/80 border-2 border-primary/20">
        <CardHeader className="text-center">
          <h1 className="font-headline text-6xl font-bold" style={{ color: 'hsl(var(--primary))' }}>Depicta</h1>
          <CardDescription className="font-body text-lg pt-2">A game of imaginative storytelling</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="font-body">Enter your name</Label>
              <Input 
                id="name" 
                placeholder="Storyteller" 
                className="font-body text-base"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                aria-label="Player Name"
              />
            </div>
            <Tabs defaultValue="create" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="create">Create Game</TabsTrigger>
                <TabsTrigger value="join">Join Game</TabsTrigger>
              </TabsList>
              <TabsContent value="create">
                  <CardFooter className="px-0 pt-6">
                    <Button onClick={handleCreateGame} className="w-full font-headline text-lg" disabled={!playerName.trim() || isLoading}>
                        {isLoading && loadingAction === 'create' ? <Loader2 className="animate-spin" /> : 'Create a New Game'}
                    </Button>
                  </CardFooter>
              </TabsContent>
              <TabsContent value="join">
                <div className="space-y-4 pt-4">
                    <div className="space-y-2">
                        <Label htmlFor="game-code">Game Code</Label>
                        <Input 
                            id="game-code" 
                            placeholder="ABCDE" 
                            value={gameCode}
                            onChange={(e) => setGameCode(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleJoinGame()}
                        />
                    </div>
                </div>
                <CardFooter className="px-0 pt-6">
                    <Button onClick={handleJoinGame} className="w-full font-headline text-lg" disabled={!playerName.trim() || !gameCode.trim() || isLoading}>
                        {isLoading && loadingAction === 'join' ? <Loader2 className="animate-spin" /> : 'Join Existing Game'}
                    </Button>
                </CardFooter>
              </TabsContent>
            </Tabs>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
