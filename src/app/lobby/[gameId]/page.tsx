'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, firestore } from '@/lib/firebase';
import type { Game, Player } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Users, Crown, Copy, Play } from 'lucide-react';
import { startGame } from '@/lib/game-service';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LanguageToggle } from '@/components/language-toggle';
import { ThemeToggle } from '@/components/theme-toggle';


export default function LobbyPage({ params }: { params: { gameId: string } }) {
    const [game, setGame] = useState<Game | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isStarting, setIsStarting] = useState(false);
    const router = useRouter();
    const { toast } = useToast();
    const currentUser = auth.currentUser;
    const gameId = params.gameId;

    useEffect(() => {
        if (!currentUser) {
            router.push('/');
            return;
        }

        const gameRef = doc(firestore, 'games', gameId);
        const unsubscribe = onSnapshot(gameRef, (docSnap) => {
            if (docSnap.exists()) {
                const gameData = docSnap.data() as Game;
                setGame(gameData);

                if(gameData.status === 'playing') {
                    router.push(`/game/${gameId}`);
                }
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Game not found',
                    description: 'The game you are trying to join does not exist.',
                });
                router.push('/');
            }
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [gameId, router, toast, currentUser]);
    
    const handleStartGame = async () => {
        if (game?.hostId !== currentUser?.uid) {
            toast({
                variant: 'destructive',
                title: 'Not the host',
                description: 'Only the host can start the game.',
            });
            return;
        }
        setIsStarting(true);
        try {
            await startGame(gameId);
        } catch (error) {
            console.error('Failed to start game:', error);
            toast({
                variant: 'destructive',
                title: 'Error starting game',
                description: 'Could not start the game. Please try again.',
            });
            setIsStarting(false);
        }
    };
    
    const copyGameCode = () => {
        navigator.clipboard.writeText(gameId);
        toast({
            title: 'Code Copied!',
            description: 'The game code has been copied to your clipboard.',
        });
    }

    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="ml-4 text-lg">Joining lobby...</p>
            </div>
        );
    }
    
    if (!game) {
        return <div className="flex h-screen w-full items-center justify-center">Game not found.</div>;
    }
    
    const isHost = game.hostId === currentUser?.uid;

    return (
        <main className="relative flex min-h-screen flex-col items-center justify-center bg-background p-4 font-body">
            <div className="absolute top-4 right-4 flex items-center gap-2">
                <LanguageToggle />
                <ThemeToggle />
            </div>
             <Button variant="outline" size="sm" className="absolute top-4 left-4 z-10" onClick={() => router.push('/')}>
                Leave Lobby
             </Button>

            <Card className="w-full max-w-2xl shadow-2xl">
                <CardHeader>
                    <CardTitle className="text-center text-4xl font-headline text-primary">Game Lobby</CardTitle>
                    <CardDescription className="text-center text-lg">
                        Waiting for players to join...
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center justify-center gap-4 rounded-lg border bg-muted p-4">
                        <p className="text-sm font-medium text-muted-foreground">Game Code:</p>
                        <p className="text-2xl font-bold tracking-widest text-foreground">{game.gameCode}</p>
                        <Button variant="ghost" size="icon" onClick={copyGameCode}>
                            <Copy className="h-5 w-5" />
                        </Button>
                    </div>

                    <div className="space-y-4">
                        <h3 className="flex items-center text-xl font-semibold">
                            <Users className="mr-2 h-6 w-6"/>
                            Players ({game.players.length})
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border p-4">
                            {game.players.map((player) => (
                                <div key={player.id} className="flex items-center gap-3 rounded-md bg-background p-2">
                                    <Avatar>
                                        <AvatarImage src={player.avatar} />
                                        <AvatarFallback>{player.name.charAt(0).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <p className="font-medium">{player.name}</p>
                                    {game.hostId === player.id && (
                                        <Crown className="ml-auto h-5 w-5 text-yellow-500" title="Host"/>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {isHost && (
                        <Button 
                            onClick={handleStartGame} 
                            className="w-full font-headline text-lg" 
                            disabled={isStarting || game.players.length < 2}
                        >
                            {isStarting ? <Loader2 className="animate-spin" /> : <Play />}
                            {isStarting ? 'Starting...' : `Start Game (${game.players.length} players)`}
                        </Button>
                    )}
                    {!isHost && (
                         <div className="text-center text-muted-foreground">
                            <p>Waiting for the host to start the game...</p>
                         </div>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
