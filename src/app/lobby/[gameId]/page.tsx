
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

const mockPlayers: Player[] = [
    { id: '1', name: 'Alice', score: 0 },
    { id: '2', name: 'Bob', score: 0 },
    { id: '3', name: 'Charlie', score: 0 },
];

const mockGame: Game = {
    id: 'mock-game',
    hostId: '1',
    players: mockPlayers,
    status: 'lobby',
    gameCode: 'MOCK'
}

export default function LobbyPage({ params }: { params: { gameId: string } }) {
    const [game, setGame] = useState<Game | null>(mockGame);
    const [isStarting, setIsStarting] = useState(false);
    const router = useRouter();
    const gameId = params.gameId;
    const { t } = useLanguage();
    const { toast } = useToast();

    const handleStartGame = async () => {
        setIsStarting(true);
        // Simulate a delay for starting the game
        setTimeout(() => {
            router.push(`/game/${gameId}`);
        }, 1000);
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
    
    // In mock mode, we can assume the user is the host for demonstration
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
                            {game.players.map((player) => (
                                <div key={player.id} className="flex items-center gap-3 rounded-md bg-background p-2">
                                    <Avatar>
                                        <AvatarFallback>{player.name.charAt(0).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <p className="font-medium">{player.name}</p>
                                    {player.id === game.hostId && (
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
