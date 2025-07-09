"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { useLanguage } from "@/context/language-context";
import { useToast } from "@/hooks/use-toast";
import { auth } from "@/lib/firebase";
import { signInAnonymously, onAuthStateChanged, type User } from "firebase/auth";
import { createGame, joinGame, getGame } from "@/lib/game-service";
import type { Player } from "@/lib/types";
import { LoginCard } from "@/components/auth/LoginCard";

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
    const storedName = localStorage.getItem('story-weaver-playerName');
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
                    title: t('authErrorTitle'),
                    description: t('authErrorDescription'),
                });
            });
        }
    });

    return () => unsubscribe();
  }, [toast, t]);

  useEffect(() => {
    if (!user) return;

    const reconnectToGame = async () => {
        const activeGameId = localStorage.getItem('story-weaver-activeGameId');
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
                localStorage.removeItem('story-weaver-activeGameId');
            } catch (error) {
                console.error("Reconnection failed:", error);
                localStorage.removeItem('story-weaver-activeGameId');
            }
        }
        setIsReconnecting(false);
    };

    reconnectToGame();
  }, [user, router]);


  const setAndStorePlayerName = (name: string) => {
    setPlayerName(name);
    localStorage.setItem('story-weaver-playerName', name);
  };

  const handleCreateGame = async () => {
    if (playerName.trim().length < 3 || !user) return;
    setIsCreating(true);

    const player: Player = {
        id: user.uid,
        name: playerName,
        score: 0,
    };

    try {
        const gameId = await createGame(player);
        localStorage.setItem('story-weaver-activeGameId', gameId);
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
        };

        await joinGame(gameId, player);
        localStorage.setItem('story-weaver-activeGameId', gameId);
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
        <LoginCard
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
