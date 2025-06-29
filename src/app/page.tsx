
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { User } from "firebase/auth";
import { onAuthStateChanged, signInAnonymously } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { createGame, joinGame } from "@/lib/game-service";
import type { Player } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card as UICard, CardContent, CardHeader, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, PlusCircle, LogIn } from "lucide-react";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";

interface InitialCardProps {
    playerName: string;
    setPlayerName: (name: string) => void;
    joinCode: string;
    setJoinCode: (code: string) => void;
    handleCreateGame: () => void;
    handleJoinGame: () => void;
    isAuthenticating: boolean;
    user: User | null;
}

function InitialCard({
    playerName,
    setPlayerName,
    joinCode,
    setJoinCode,
    handleCreateGame,
    handleJoinGame,
    isAuthenticating,
    user
}: InitialCardProps) {

    return (
        <div className="flex flex-col items-center justify-center text-center h-full animate-fade-in">
            <UICard className="w-full max-w-lg p-8 shadow-2xl bg-card/80 backdrop-blur-sm">
                <CardHeader>
                    <h1 className="font-headline text-5xl md:text-6xl font-bold text-primary">Depicta</h1>
                    <CardDescription className="text-muted-foreground text-lg mt-2">A game of imaginative storytelling</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="text-left">
                        <Label htmlFor="playerName" className="font-headline text-xl">Your Name</Label>
                        <Input
                            id="playerName"
                            value={playerName}
                            onChange={(e) => setPlayerName(e.target.value)}
                            placeholder="Enter your name..."
                            className="mt-2 text-lg"
                            maxLength={25}
                        />
                        {playerName.length > 0 && playerName.trim().length < 3 ? (
                            <p className="text-[11px] text-destructive mt-2">Name must be at least 3 characters.</p>
                        ) : (
                            <p className="text-[11px] text-muted-foreground mt-2">Your name will be visible to other players.</p>
                        )}
                    </div>
                    <div className="space-y-4">
                        <Button onClick={handleCreateGame} size="lg" className="w-full text-lg" disabled={isAuthenticating || !user || playerName.trim().length < 3}>
                            {isAuthenticating && !user ? (
                                <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                            ) : (
                                <PlusCircle className="mr-2 h-6 w-6" />
                            )}
                            {isAuthenticating && !user ? "Connecting..." : "Create Game"}
                        </Button>
                    </div>
                    <div className="flex items-center space-x-2">
                        <hr className="flex-grow border-border" />
                        <span className="text-muted-foreground">OR</span>
                        <hr className="flex-grow border-border" />
                    </div>
                    <div className="space-y-4">
                        <div className="flex gap-2">
                            <Input
                                value={joinCode}
                                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                                placeholder="Enter code..."
                                className="text-lg"
                                maxLength={4}
                            />
                            <Button onClick={handleJoinGame} size="lg" className="text-lg" disabled={isAuthenticating || !user || !joinCode || playerName.trim().length < 3}>
                                <LogIn className="mr-2 h-6 w-6" /> Join Game
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </UICard>
        </div>
    );
}

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [playerName, setPlayerName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        try {
          const userCredential = await signInAnonymously(auth);
          setUser(userCredential.user);
        } catch (error) {
          console.error("Anonymous sign-in failed:", error);
          toast({
            variant: "destructive",
            title: "Authentication Failed",
            description: "Could not connect to the server. Please refresh the page.",
          });
        }
      } else {
        setUser(currentUser);
      }
      setIsAuthenticating(false);
    });

    return () => unsubscribe();
  }, [toast]);

  const handleCreateGame = async () => {
    if (!user || playerName.trim().length < 3) return;

    const player: Player = {
      id: user.uid,
      name: playerName,
      score: 0,
      avatar: `https://api.dicebear.com/8.x/bottts-neutral/svg?seed=${user.uid}`
    };

    try {
      const gameId = await createGame(player);
      router.push(`/lobby/${gameId}`);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to Create Game",
        description: "Please try again later.",
      });
    }
  };

  const handleJoinGame = async () => {
    if (!user || !joinCode || playerName.trim().length < 3) return;

    const player: Player = {
      id: user.uid,
      name: playerName,
      score: 0,
       avatar: `https://api.dicebear.com/8.x/bottts-neutral/svg?seed=${user.uid}`
    };

    try {
      // We use the joinCode as the gameId, as they are the same
      await joinGame(joinCode, player);
      router.push(`/lobby/${joinCode}`);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to Join Game",
        description: "The game code might be invalid. Please check the code and try again.",
      });
    }
  };
  
  if (isAuthenticating && !user) {
      return (
          <div className="flex h-screen w-full items-center justify-center bg-background">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="ml-4 text-lg">Connecting...</p>
          </div>
      )
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-8 md:p-12 lg:p-24 font-body">
        <div className="absolute top-4 right-4 flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
        </div>
        <InitialCard
            playerName={playerName}
            setPlayerName={setPlayerName}
            joinCode={joinCode}
            setJoinCode={setJoinCode}
            handleCreateGame={handleCreateGame}
            handleJoinGame={handleJoinGame}
            isAuthenticating={isAuthenticating}
            user={user}
        />
    </main>
  );
}
