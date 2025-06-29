
'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import type { Game, Player } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Users, Crown, Copy, Play } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LanguageToggle } from '@/components/language-toggle';
import { ThemeToggle } from '@/components/theme-toggle';
import { useLanguage } from '@/context/language-context';
import { useToast } from '@/hooks/use-toast';
import { auth, firestore } from '@/lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { startGame, updateGameSettings } from '@/lib/game-service';
import type { GameSettings } from '@/lib/types';

export default function LobbyPage() {
    const [game, setGame] = useState<Game | null>(null);
    const [isStarting, setIsStarting] = useState(false);
    const router = useRouter();
    const params = useParams();
    const gameId = params.gameId as string;
    const { t } = useLanguage();
    const { toast } = useToast();
    const user = auth.currentUser;

    useEffect(() => {
        if (!gameId) return;
        const gameRef = doc(firestore, 'games', gameId);

        const unsubscribe = onSnapshot(gameRef, (docSnap) => {
            if (docSnap.exists()) {
                const gameData = docSnap.data() as Game;
                setGame(gameData);
                if (gameData.status === 'playing') {
                    router.replace(`/game/${gameId}`);
                }
            } else {
                toast({
                    variant: 'destructive',
                    title: t('gameNotFoundErrorTitle'),
                    description: t('gameNotFoundErrorDescription'),
                });
                router.push('/');
            }
        });

        return () => unsubscribe();
    }, [gameId, router, t, toast]);

    const handleStartGame = async () => {
        if (!game) return;
        setIsStarting(true);
        try {
            await startGame(game.id);
        } catch (error) {
            console.error("Error starting game:", error);
            toast({
                variant: 'destructive',
                title: "Error",
                description: "Could not start the game. Please try again.",
            });
            setIsStarting(false);
        }
    };
    
    const copyGameCode = () => {
        if (!game?.gameCode) return;
        navigator.clipboard.writeText(game.gameCode);
        toast({
            description: t('gameCodeCopied'),
        })
    }

    const handleSettingsChange = async (key: keyof GameSettings, value: string) => {
        if (!game) return;
        const numericValue = parseInt(value, 10);
        try {
            await updateGameSettings(game.id, { [key]: numericValue });
        } catch (error) {
             toast({
                variant: 'destructive',
                title: "Error",
                description: "Failed to update game settings.",
            });
        }
    }

    if (!game || !user) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="ml-4 text-lg">{t('joiningLobby')}</p>
            </div>
        );
    }
    
    const isHost = game.hostId === user.uid;

    return (
        <main className="relative flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 font-body md:flex-row md:items-start md:justify-center md:gap-8 md:pt-24">
            <div className="absolute top-4 right-4 flex items-center gap-2">
                <LanguageToggle />
                <ThemeToggle />
            </div>
             <Button variant="outline" size="sm" className="absolute top-4 left-4 z-10" onClick={() => router.push('/')}>
                {t('leaveLobbyButton')}
             </Button>

            <Card className="w-full max-w-2xl shadow-2xl order-2 md:order-1">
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

                    {isHost && (
                        <div className="space-y-4 rounded-lg border bg-background/50 p-4">
                            <h3 className="font-headline text-xl text-primary">{t('gameSettingsTitle')}</h3>
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="max-score">{t('pointsToWinLabel')}</Label>
                                    <Select
                                        disabled={!isHost}
                                        value={String(game.settings?.maxScore ?? 30)}
                                        onValueChange={(value) => handleSettingsChange('maxScore', value)}
                                        >
                                        <SelectTrigger id="max-score" className="text-base">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="20">20</SelectItem>
                                            <SelectItem value="30">30</SelectItem>
                                            <SelectItem value="40">40</SelectItem>
                                            <SelectItem value="50">50</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="max-rounds">{t('maxRoundsLabel')}</Label>
                                    <Select
                                        disabled={!isHost}
                                        value={String(game.settings?.maxRounds ?? 10)}
                                        onValueChange={(value) => handleSettingsChange('maxRounds', value)}
                                        >
                                        <SelectTrigger id="max-rounds" className="text-base">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="5">5</SelectItem>
                                            <SelectItem value="10">10</SelectItem>
                                            <SelectItem value="15">15</SelectItem>
                                            <SelectItem value="20">20</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>
                    )}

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

            <Card className="w-full max-w-xs shadow-xl order-1 md:order-2 mb-8 md:mb-0">
                <CardHeader>
                    <CardTitle className="flex items-center text-2xl font-headline">
                        <Users className="mr-2 h-6 w-6 text-primary"/>
                        {t('players')} ({game.players.length})
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    {game.players.map((player) => (
                        <div key={player.id} className="flex items-center gap-3 rounded-lg border bg-background/50 p-2">
                            <Avatar>
                                <AvatarImage src={player.avatar} />
                                <AvatarFallback>{player.name.charAt(0).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <p className="font-medium truncate">{player.name}</p>
                            {player.id === game.hostId && (
                                <Crown className="ml-auto h-5 w-5 text-yellow-500" title={t('host')}/>
                            )}
                        </div>
                    ))}
                </CardContent>
            </Card>

        </main>
    );
}
