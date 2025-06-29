
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card as UICard, CardContent, CardHeader, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, PlusCircle, LogIn } from "lucide-react";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { useLanguage } from "@/context/language-context";
import { useToast } from "@/hooks/use-toast";
import { auth } from "@/lib/firebase";
import { signInAnonymously, onAuthStateChanged, type User } from "firebase/auth";
import { createGame, joinGame, getGame } from "@/lib/game-service";
import type { Player } from "@/lib/types";

interface InitialCardProps {
    playerName: string;
    setPlayerName: (name: string) => void;
    joinCode: string;
    setJoinCode: (code: string) => void;
    handleCreateGame: () => void;
    handleJoinGame: () => void;
    isCreating: boolean;
    isJoining: boolean;
    isActionsDisabled: boolean;
}

function InitialCard({
    playerName,
    setPlayerName,
    joinCode,
    setJoinCode,
    handleCreateGame,
    handleJoinGame,
    isCreating,
    isJoining,
    isActionsDisabled,
}: InitialCardProps) {
    const { t } = useLanguage();

    return (
        <div className="flex flex-col items-center justify-center text-center h-full animate-fade-in">
            <UICard className="w-full max-w-lg p-8 shadow-2xl bg-card/80 backdrop-blur-sm border-2 border-border">
                <CardHeader>
                    <h1 className="font-headline text-5xl md:text-6xl font-bold text-primary">{t('homeTitle')}</h1>
                    <CardDescription className="text-muted-foreground text-lg mt-2">{t('homeDescription')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="text-left">
                        <Label htmlFor="playerName" className="font-headline text-xl">{t('yourNameLabel')}</Label>
                        <Input
                            id="playerName"
                            value={playerName}
                            onChange={(e) => setPlayerName(e.target.value)}
                            placeholder={t('yourNamePlaceholder')}
                            className="mt-2 text-lg"
                            maxLength={25}
                        />
                         {playerName.length > 0 && playerName.trim().length < 3 ? (
                            <p className="text-[11px] text-destructive mt-2">{t('nameMinLengthError')}</p>
                        ) : (
                            <p className="text-[11px] text-muted-foreground mt-2">{t('nameVisibilityHint')}</p>
                        )}
                    </div>
                    <div className="space-y-4">
                        <Button onClick={handleCreateGame} size="lg" className="w-full text-lg" disabled={isActionsDisabled}>
                            {isCreating ? (
                                <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                            ) : (
                                <PlusCircle className="mr-2 h-6 w-6" />
                            )}
                            {isCreating ? t('creatingGameButton') : t('createGameButton')}
                        </Button>
                    </div>
                    <div className="flex items-center space-x-2">
                        <hr className="flex-grow border-border" />
                        <span className="text-muted-foreground">{t('or')}</span>
                        <hr className="flex-grow border-border" />
                    </div>
                    <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row gap-2">
                            <Input
                                value={joinCode}
                                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                                placeholder={t('joinCodePlaceholder')}
                                className="text-lg"
                                maxLength={4}
                            />
                            <Button onClick={handleJoinGame} size="lg" className="text-lg" disabled={isActionsDisabled || !joinCode}>
                                {isJoining ? <Loader2 className="mr-2 h-6 w-6 animate-spin" /> : <LogIn className="mr-2 h-6 w-6" />} 
                                {isJoining ? t('joiningGameButton') : t('joinGameButton')}
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </UICard>
        </div>
    );
}

export default function HomePage() {
  const [playerName, setPlayerName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isReconnecting, setIsReconnecting] = useState(true);
  const router = useRouter();
  const { t } = useLanguage();
  const { toast } = useToast();

  useEffect(() => {
    const storedName = localStorage.getItem('depicta-playerName');
    if (storedName) {
      setPlayerName(storedName);
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        if (currentUser) {
            setUser(currentUser);
        } else {
            signInAnonymously(auth).catch(error => {
                console.error("Anonymous sign-in failed", error);
                toast({
                    variant: 'destructive',
                    title: 'Authentication Error',
                    description: 'Could not sign you in. Please refresh the page.',
                });
            });
        }
    });

    return () => unsubscribe();
  }, [toast]);

  useEffect(() => {
    if (!user) return;

    const reconnectToGame = async () => {
        const activeGameId = localStorage.getItem('depicta-activeGameId');
        if (activeGameId) {
            try {
                const game = await getGame(activeGameId);
                if (game && (game.status === 'lobby' || game.status === 'playing')) {
                    const isPlayer = game.players.some(p => p.id === user.uid);
                    const isSpectator = game.spectators?.some(s => s.id === user.uid);

                    if (isPlayer || isSpectator) {
                        const targetUrl = game.status === 'lobby' ? `/lobby/${game.id}` : `/game/${game.id}`;
                        router.replace(targetUrl);
                        return; // Exit to prevent setting isReconnecting to false
                    }
                }
                // If game not found, or user not in it, clean up
                localStorage.removeItem('depicta-activeGameId');
            } catch (error) {
                console.error("Reconnection failed:", error);
                localStorage.removeItem('depicta-activeGameId');
            }
        }
        setIsReconnecting(false);
    };

    reconnectToGame();
  }, [user, router]);


  const setAndStorePlayerName = (name: string) => {
    setPlayerName(name);
    localStorage.setItem('depicta-playerName', name);
  };

  const handleCreateGame = async () => {
    if (playerName.trim().length < 3 || !user) return;
    setIsCreating(true);

    const player: Player = {
        id: user.uid,
        name: playerName,
        score: 0,
        avatar: `https://api.dicebear.com/8.x/bottts-neutral/svg?seed=${user.uid}`
    };

    try {
        const gameId = await createGame(player);
        localStorage.setItem('depicta-activeGameId', gameId);
        router.push(`/lobby/${gameId}`);
    } catch (error) {
        console.error("Error creating game:", error);
        let description = t('errorCreatingGameDescription');
        if (error instanceof Error && (error as any).code === 'permission-denied') {
            description = t('errorPermissionDeniedDescription');
        }
        toast({
            variant: 'destructive',
            title: t('errorCreatingGameTitle'),
            description,
        });
        setIsCreating(false);
    }
  };

  const handleJoinGame = async () => {
    if (!joinCode || playerName.trim().length < 3 || !user) return;
    setIsJoining(true);
    
    const gameId = joinCode.toLowerCase();

    try {
        const gameExists = await getGame(gameId);
        if (!gameExists) {
             toast({
                variant: 'destructive',
                title: t('gameNotFoundErrorTitle'),
                description: t('gameNotFoundErrorDescription'),
            });
            setIsJoining(false);
            return;
        }

        const player: Player = {
            id: user.uid,
            name: playerName,
            score: 0,
            avatar: `https://api.dicebear.com/8.x/bottts-neutral/svg?seed=${user.uid}`
        };

        await joinGame(gameId, player);
        localStorage.setItem('depicta-activeGameId', gameId);
        router.push(`/lobby/${gameId}`);
    } catch (error) {
        console.error("Error joining game:", error);
        let description = t('errorJoiningGameDescription');
        let title = t('errorJoiningGameTitle');

        if (error instanceof Error) {
            if (error.message === 'Game is full.') {
                title = t('gameIsFullTitle');
                description = t('gameIsFullDescription');
            } else if ((error as any).code === 'permission-denied') {
                description = t('errorPermissionDeniedDescription');
            }
        }
        
        toast({
            variant: 'destructive',
            title,
            description,
        });
        setIsJoining(false);
    }
  };

  const isActionsDisabled = isCreating || isJoining || playerName.trim().length < 3 || !user;

  if (isReconnecting) {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center p-8 md:p-12 font-body">
            <div className="flex flex-col items-center justify-center text-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-lg text-muted-foreground">{t('reconnectingMessage')}</p>
            </div>
        </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 md:p-12 font-body">
        <div className="absolute top-4 right-4 flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
        </div>
        <InitialCard
            playerName={playerName}
            setPlayerName={setAndStorePlayerName}
            joinCode={joinCode}
            setJoinCode={setJoinCode}
            handleCreateGame={handleCreateGame}
            handleJoinGame={handleJoinGame}
            isCreating={isCreating}
            isJoining={isJoining}
            isActionsDisabled={isActionsDisabled}
        />
    </main>
  );
}
