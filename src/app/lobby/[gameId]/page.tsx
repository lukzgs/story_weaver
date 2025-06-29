
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Game, Player } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Users, Crown, Copy, Play } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { LanguageToggle } from '@/components/language-toggle';
import { ThemeToggle } from '@/components/theme-toggle';
import { useLanguage } from '@/context/language-context';
import { useToast } from '@/hooks/use-toast';


export default function LobbyPage({ params }: { params: { gameId: string } }) {
    const [game, setGame] = useState<Game | null>(null);
    const [isStarting, setIsStarting] = useState(false);
    const router = useRouter();
    const gameId = params.gameId;
    const { t } = useLanguage();
    const { toast } = useToast();

    useEffect(() => {
        // Mock game data since Firebase is disabled
        const playerName = localStorage.getItem('depicta-playerName') || 'You';
        const players = [
            { id: 'player1-id', name: playerName, score: 0 },
            { id: 'player2-id', name: 'Bot Alice', score: 0 },
            { id: 'player3-id', name: 'Bot Bob', score: 0 },
        ];
        const mockGame: Game = {
            id: gameId,
            gameCode: gameId.toUpperCase(),
            hostId: 'player1-id',
            players: players,
            status: 'lobby',
        };
        setGame(mockGame);

        // If the game was supposed to be playing, redirect
        if (game?.status === 'playing') {
            router.push(`/game/${gameId}`);
        }
    }, [gameId, router, game?.status]);


    const handleStartGame = async () => {
        setIsStarting(true);
        // In a real scenario, this would update Firebase.
        // Here, we just navigate.
        router.push(`/game/${gameId}`);
    };
    
    const copyGameCode = () => {
        if (!game?.gameCode) return;
        navigator.clipboard.writeText(game.gameCode);
        toast({
            description: t('gameCodeCopied'),
        })
    }

    if (!game) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="ml-4 text-lg">{t('joiningLobby')}</p>
            </div>
        );
    }
    
    // For mock purposes, assume the first player is always the host.
    const isHost = true;

    return (
        <main className="relative flex min-h-screen flex-col items-center justify-center bg-background p-4 font-body">
            <div className="absolute top-4 right-4 flex items-center gap-2">
                <LanguageToggle />
                <ThemeToggle />
            </div>
             <Button variant="outline" size="sm" className="absolute top-4 left-4 z-10" onClick={() => router.push('/')}>
                {t('leaveLobbyButton')}
             </Button>

            <Card className="w-full max-w-2xl shadow-2xl">
                <CardHeader>
                    <CardTitle className="text-center text-4xl font-headline text-primary">{t('lobbyTitle')}</CardTitle>
                    <CardDescription className="text-center text-lg">
                        {t('lobbyDescription')}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center justify-center gap-4 rounded-lg border bg-muted p-4">
                        <p className="text-sm font-medium text-muted-foreground">{t('gameCodeLabel')}</p>
                        <p className="text-2xl font-bold tracking-widest text-foreground">{game.gameCode}</p>
                        <Button variant="ghost" size="icon" onClick={copyGameCode}>
                            <Copy className="h-5 w-5" />
                        </Button>
                    </div>

                    <div className="space-y-4">
                        <h3 className="flex items-center text-xl font-semibold">
                            <Users className="mr-2 h-6 w-6"/>
                            {t('players')} ({game.players.length})
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border p-4">
                            {game.players.map((player, index) => (
                                <div key={player.id} className="flex items-center gap-3 rounded-md bg-background p-2">
                                    <Avatar>
                                        <AvatarFallback>{player.name.charAt(0).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <p className="font-medium">{player.name}</p>
                                    {index === 0 && (
                                        <Crown className="ml-auto h-5 w-5 text-yellow-500" title={t('host')}/>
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
                            {isStarting ? t('startingGameButton') : `${t('startGameButton')} (${game.players.length} ${t('playersCount')})`}
                        </Button>
                    )}
                    {!isHost && (
                         <div className="text-center text-muted-foreground">
                            <p>{t('waitingForHost')}</p>
                         </div>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
