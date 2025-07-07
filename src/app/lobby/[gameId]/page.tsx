'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import type { Game, Player, GameSettings } from '@/lib/types';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Users, Crown, Copy, Play, UserPlus } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { LanguageToggle } from '@/components/language-toggle';
import { ThemeToggle } from '@/components/theme-toggle';
import { useLanguage } from '@/context/language-context';
import { useToast } from '@/hooks/use-toast';
import { auth } from '@/lib/firebase';
import { getGame, updateGameSettings, startGame, leaveGame, addBotToGame } from '@/lib/game-service';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function LobbyPage() {
    const [game, setGame] = useState<Game | null>(null);
    const [currentSettings, setCurrentSettings] = useState<GameSettings | null>(null);
    const [isStarting, setIsStarting] = useState(false);
    const [isAddingBot, setIsAddingBot] = useState(false);
    const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
    const router = useRouter();
    const params = useParams();
    const gameId = params?.gameId as string;
    const { t } = useLanguage();
    const { toast } = useToast();
    const user = auth.currentUser;

    useEffect(() => {
        if (!gameId) return;

        let intervalId: ReturnType<typeof setInterval>;
        let isActive = true;

        const pollGame = async () => {
            if (!isActive) return;

            try {
                const gameData = await getGame(gameId);
                if (gameData && isActive) {
                    setGame(gameData);
                    if (gameData.status === 'playing') {
                        router.replace(`/game/${gameId}`);
                    }
                } else if (!gameData && isActive) {
                    toast({
                        variant: 'destructive',
                        title: t('gameNotFoundErrorTitle'),
                        description: t('gameNotFoundErrorDescription'),
                    });
                    router.push('/');
                }
            } catch (error) {
                if (isActive) {
                    console.error('Error fetching game:', error);
                    toast({
                        variant: 'destructive',
                        title: t('gameNotFoundErrorTitle'),
                        description: t('gameNotFoundErrorDescription'),
                    });
                    router.push('/');
                }
            }
        };

        // Initial poll
        pollGame();

        // Set up polling interval (every 2 seconds)
        intervalId = setInterval(pollGame, 2000);

        // Cleanup function
        return () => {
            isActive = false;
            if (intervalId) {
                clearInterval(intervalId);
            }
        };
    }, [gameId, router, t, toast]);

    useEffect(() => {
        if (game && !currentSettings) {
            const settings = game.settings;
            setCurrentSettings({ 
                maxScore: settings?.maxScore ?? 30, 
                maxRounds: settings?.maxRounds ?? 10,
                roundsAsStoryteller: settings?.roundsAsStoryteller ?? 2,
                useMaxScore: settings?.useMaxScore ?? true,
                useMaxRounds: settings?.useMaxRounds ?? false,
                useRoundsAsStoryteller: settings?.useRoundsAsStoryteller ?? false,
                noNewCardsMode: settings?.noNewCardsMode ?? false,
                narratorSeesAll: settings?.narratorSeesAll ?? false,
            });
        }
    }, [game, currentSettings]);

    const handleLeaveLobby = async () => {
        if (!user) return;
        try {
            await leaveGame(gameId, user.uid);
            localStorage.removeItem('story-weaver-activeGameId');
            router.push('/');
        } catch (error) {
            console.error("Error leaving lobby:", error);
            toast({
                variant: 'destructive',
                title: t('errorTitle'),
                description: t('leaveLobbyError'),
            });
        }
    };

    const handleStartGame = async () => {
        if (!game) return;
        setIsStarting(true);
        try {
            await startGame(game.id);
        } catch (error) {
            console.error("Error starting game:", error);
            toast({
                variant: 'destructive',
                title: t('startGameErrorTitle'),
                description: error instanceof Error ? error.message : t('startGameErrorDescription'),
            });
            setIsStarting(false);
        }
    };
    
    const copyGameCode = () => {
        if (!game?.gameCode) return;
        navigator.clipboard.writeText(game.gameCode.toUpperCase());
        toast({
            description: t('gameCodeCopied'),
        })
    }

    const handleSettingsChange = (key: keyof GameSettings, value: number) => {
        setCurrentSettings((prev: any) => prev ? { ...prev, [key]: value } : null);
    }
    
    const handleSettingsCommit = async (key: keyof GameSettings, value: number) => {
        if (!game) return;
        try {
            await updateGameSettings(game.id, { [key]: value });
        } catch (error) {
             toast({
                variant: 'destructive',
                title: t('errorTitle'),
                description: t('updateSettingsError'),
            });
        }
    }

    const handleConditionToggle = async (key: 'useMaxScore' | 'useMaxRounds' | 'useRoundsAsStoryteller') => {
        if (!currentSettings || !game) return;
    
        const newSettings = { ...currentSettings };
        const isChecking = !newSettings[key];
        
        newSettings[key] = isChecking;
    
        // Mutual exclusivity for round-based conditions
        if (key === 'useMaxRounds' && isChecking) {
            newSettings.useRoundsAsStoryteller = false;
        }
        if (key === 'useRoundsAsStoryteller' && isChecking) {
            newSettings.useMaxRounds = false;
        }
    
        // Ensure at least one condition is active
        const activeCount = (newSettings.useMaxScore ? 1 : 0) + (newSettings.useMaxRounds ? 1 : 0) + (newSettings.useRoundsAsStoryteller ? 1 : 0);
        if (activeCount === 0 && !newSettings.noNewCardsMode) {
             toast({
                variant: 'destructive',
                title: t('winConditionErrorTitle'),
                description: t('winConditionErrorDescription'),
            });
            return; // Abort change
        }

        // Fixed hand mode is exclusive
        if (isChecking && newSettings.noNewCardsMode) {
            newSettings.noNewCardsMode = false;
        }
    
        setCurrentSettings(newSettings);
        
        const updatePayload: Partial<GameSettings> = {
            useMaxScore: newSettings.useMaxScore,
            useMaxRounds: newSettings.useMaxRounds,
            useRoundsAsStoryteller: newSettings.useRoundsAsStoryteller,
            noNewCardsMode: newSettings.noNewCardsMode,
        };
    
        try {
            await updateGameSettings(game.id, updatePayload);
        } catch (error) {
             toast({
                variant: 'destructive',
                title: t('errorTitle'),
                description: t('updateSettingsError'),
            });
        }
    }

    const handleVariantToggle = async (key: 'noNewCardsMode' | 'narratorSeesAll') => {
        if (!currentSettings || !game) return;

        const isChecking = !currentSettings[key];
        const newSettings = { ...currentSettings, [key]: isChecking };
    
        if (key === 'noNewCardsMode' && isChecking && game.players.length > 6) {
            toast({
                variant: 'destructive',
                title: t('fixedHandModePlayerLimitTitle'),
                description: t('fixedHandModePlayerLimitDescription'),
            });
            return;
        }
    
        const updatePayload: Partial<GameSettings> = { [key]: isChecking };
    
        // If activating 'noNewCardsMode', disable all other win conditions.
        if (key === 'noNewCardsMode') {
            if (isChecking) {
                newSettings.useMaxScore = false;
                newSettings.useMaxRounds = false;
                newSettings.useRoundsAsStoryteller = false;
                updatePayload.useMaxScore = false;
                updatePayload.useMaxRounds = false;
                updatePayload.useRoundsAsStoryteller = false;
            } else {
                // If deactivating 'noNewCardsMode', revert to a default win condition if none are active.
                if (!newSettings.useMaxScore && !newSettings.useMaxRounds && !newSettings.useRoundsAsStoryteller) {
                    newSettings.useMaxScore = true;
                    updatePayload.useMaxScore = true;
                }
            }
        }
    
        setCurrentSettings(newSettings);
        try {
            await updateGameSettings(game.id, updatePayload);
        } catch (error) {
             toast({
                variant: 'destructive',
                title: t('errorTitle'),
                description: t('updateSettingsError'),
            });
            // Revert local state on error
            setCurrentSettings(currentSettings);
        }
    };

    const handleAddBot = async () => {
        if (!game) return;
        setIsAddingBot(true);
        try {
            await addBotToGame(game.id);
        } catch (error) {
            console.error("Error adding bot:", error);
            let description = t('addBotError');
            if (error instanceof Error) {
                description = error.message;
            }
            toast({
                variant: 'destructive',
                title: t('errorTitle'),
                description,
            });
        } finally {
            setIsAddingBot(false);
        }
    };

    if (!game || !user || !currentSettings) {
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
             <Button className="border bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 absolute top-4 left-4 z-10" onClick={() => setIsLeaveConfirmOpen(true)}>
                {t('leaveLobbyButton')}
             </Button>

            <Card className="w-full max-w-2xl shadow-2xl mb-8 md:order-1 md:mb-0">
                <CardHeader>
                    <CardTitle className="text-center text-4xl font-headline text-primary">{t('lobbyTitle')}</CardTitle>
                    <CardDescription className="text-center text-lg">
                        {t('lobbyDescription')}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center justify-center gap-4 rounded-lg border bg-muted p-4">
                        <p className="text-sm font-medium text-muted-foreground">{t('gameCodeLabel')}</p>
                        <p className="text-2xl font-bold tracking-widest text-foreground">{game.gameCode.toUpperCase()}</p>
                        <Button className="hover:bg-accent hover:text-accent-foreground h-10 w-10" onClick={copyGameCode}>
                            <Copy className="h-5 w-5" />
                        </Button>
                    </div>

                    {isHost && (
                        <div className="space-y-4 rounded-lg border bg-background/50 p-4">
                            <h3 className="font-headline text-xl text-primary">{t('gameSettingsTitle')}</h3>
                            
                            <div className="pt-2">
                                <h4 className="mb-4 text-sm font-medium text-muted-foreground">{t('winConditions')}</h4>
                                <div className="grid grid-cols-1 gap-y-6">
                                    {/* Max Score */}
                                    <div className="flex items-center gap-4">
                                        <div className="grid gap-2 w-full">
                                            <div className="flex justify-between items-center">
                                                <Label htmlFor="max-score" className={!currentSettings.useMaxScore ? 'text-muted-foreground/50' : ''}>
                                                    {t('pointsToWinLabel')}
                                                </Label>
                                                <span className={cn(
                                                    "w-12 text-center font-bold text-lg",
                                                    currentSettings.useMaxScore ? 'text-primary' : 'text-muted-foreground/50'
                                                )}>{currentSettings.maxScore}</span>
                                            </div>
                                            <Slider
                                                id="max-score"
                                                disabled={!isHost || !currentSettings.useMaxScore}
                                                value={[currentSettings.maxScore]}
                                                onValueChange={(value: any) => handleSettingsChange('maxScore', value[0])}
                                                onValueCommit={(value: any) => handleSettingsCommit('maxScore', value[0])}
                                                max={150} min={15} step={5}
                                            />
                                        </div>
                                        <Checkbox
                                            id="useMaxScore"
                                            checked={currentSettings.useMaxScore}
                                            onCheckedChange={() => handleConditionToggle('useMaxScore')}
                                            disabled={!isHost || currentSettings.noNewCardsMode}
                                        />
                                    </div>

                                    {/* Max Rounds */}
                                    <div className="flex items-center gap-4">
                                        <div className="grid gap-2 w-full">
                                            <div className="flex justify-between items-center">
                                                <Label htmlFor="max-rounds" className={!currentSettings.useMaxRounds ? 'text-muted-foreground/50' : ''}>
                                                    {t('maxRoundsLabel')}
                                                </Label>
                                                <span className={cn(
                                                    "w-12 text-center font-bold text-lg",
                                                    currentSettings.useMaxRounds ? 'text-primary' : 'text-muted-foreground/50'
                                                )}>{currentSettings.maxRounds}</span>
                                            </div>
                                            <Slider
                                                id="max-rounds"
                                                disabled={!isHost || !currentSettings.useMaxRounds}
                                                value={[currentSettings.maxRounds]}
                                                onValueChange={(value: any) => handleSettingsChange('maxRounds', value[0])}
                                                onValueCommit={(value: any) => handleSettingsCommit('maxRounds', value[0])}
                                                max={25} min={5} step={1}
                                            />
                                        </div>
                                        <Checkbox
                                            id="useMaxRounds"
                                            checked={currentSettings.useMaxRounds}
                                            onCheckedChange={() => handleConditionToggle('useMaxRounds')}
                                            disabled={!isHost || currentSettings.noNewCardsMode}
                                        />
                                    </div>

                                    {/* Rounds As Storyteller */}
                                    <div className="flex items-center gap-4">
                                        <div className="grid gap-2 w-full">
                                            <div className="flex justify-between items-center">
                                                <Label htmlFor="rounds-as-storyteller" className={!currentSettings.useRoundsAsStoryteller ? 'text-muted-foreground/50' : ''}>
                                                    {t('storytellerRoundsLabel')}
                                                </Label>
                                                <span className={cn(
                                                    "w-12 text-center font-bold text-lg",
                                                    currentSettings.useRoundsAsStoryteller ? 'text-primary' : 'text-muted-foreground/50'
                                                )}>{currentSettings.roundsAsStoryteller}</span>
                                            </div>
                                            <Slider
                                                id="rounds-as-storyteller"
                                                disabled={!isHost || !currentSettings.useRoundsAsStoryteller}
                                                value={[currentSettings.roundsAsStoryteller]}
                                                onValueChange={(value: any) => handleSettingsChange('roundsAsStoryteller', value[0])}
                                                onValueCommit={(value: any) => handleSettingsCommit('roundsAsStoryteller', value[0])}
                                                max={5} min={1} step={1}
                                            />
                                        </div>
                                        <Checkbox
                                            id="useRoundsAsStoryteller"
                                            checked={currentSettings.useRoundsAsStoryteller}
                                            onCheckedChange={() => handleConditionToggle('useRoundsAsStoryteller')}
                                            disabled={!isHost || currentSettings.noNewCardsMode}
                                        />
                                    </div>
                                </div>
                            </div>
                            
                            <div className="pt-2">
                                <h4 className="mb-4 text-sm font-medium text-muted-foreground">{t('gameVariantsTitle')}</h4>
                                 <div className="space-y-3">
                                    <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
                                        <div>
                                            <Label htmlFor="noNewCardsMode" className="font-medium">
                                                {t('fixedHandModeLabel')}
                                            </Label>
                                            <p className="text-xs text-muted-foreground">
                                                {t('fixedHandModeDescription')}
                                            </p>
                                        </div>
                                        <Checkbox
                                            id="noNewCardsMode"
                                            checked={currentSettings.noNewCardsMode}
                                            onCheckedChange={() => handleVariantToggle('noNewCardsMode')}
                                            disabled={!isHost || game.players.length > 6}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
                                        <div>
                                            <Label htmlFor="narratorSeesAll" className="font-medium">
                                                {t('narratorSeesAllLabel')}
                                            </Label>
                                            <p className="text-xs text-muted-foreground">
                                                {t('narratorSeesAllDescription')}
                                            </p>
                                        </div>
                                        <Checkbox
                                            id="narratorSeesAll"
                                            checked={!!currentSettings.narratorSeesAll}
                                            onCheckedChange={() => handleVariantToggle('narratorSeesAll')}
                                            disabled={!isHost}
                                        />
                                    </div>
                                </div>
                            </div>

                        </div>
                    )}

                    {isHost && (
                         <div className="flex flex-col gap-2 mt-4">
                            <Button
                                onClick={handleAddBot}
                                className="border bg-background hover:bg-accent hover:text-accent-foreground w-full hidden"
                                disabled={isAddingBot || (game?.players.length ?? 0) >= 12}
                            >
                                {isAddingBot ? <Loader2 className="animate-spin" /> : <UserPlus />}
                                {t('addBotButton')}
                            </Button>
                            <Button 
                                onClick={handleStartGame} 
                                className="w-full font-headline text-lg" 
                                disabled={isStarting || game.players.length < 3}
                            >
                                {isStarting ? <Loader2 className="animate-spin" /> : <Play />}
                                {isStarting ? t('startingGameButton') : `${t('startGameButton')} (${game.players.length} ${t('playersCount')})`}
                            </Button>
                        </div>
                    )}
                    {!isHost && (
                         <div className="text-center text-muted-foreground">
                            <p>{t('waitingForHost')}</p>
                         </div>
                    )}
                </CardContent>
            </Card>

            <Card className="w-full max-w-xs shadow-xl md:order-2">
                <CardHeader>
                    <CardTitle className="flex items-center text-2xl font-headline">
                        <Users className="mr-2 h-6 w-6 text-primary"/>
                        {t('players')} ({game.players.length})
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    {game.players.map((player: any) => (
                        <div key={player.id} className="flex items-center gap-3 rounded-lg border bg-background/50 p-2">
                            <Avatar className="h-9 w-9 border border-ring">
                                <AvatarFallback className={cn("text-card-foreground", player.avatarColor)}>{player.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <div className="flex items-center gap-2 overflow-hidden">
                              <p className="font-medium truncate">{player.name}</p>
                              {player.id === game.hostId && (
                                  <Crown className="h-4 w-4 text-yellow-500 shrink-0" />
                              )}
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>

            <AlertDialog open={isLeaveConfirmOpen} onOpenChange={setIsLeaveConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('leaveLobbyConfirmTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t('leaveLobbyConfirmDescription')}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t('cancelButton')}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleLeaveLobby} className={buttonVariants({ variant: 'destructive' })}>{t('leaveButton')}</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </main>
    );
}
