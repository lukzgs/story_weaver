
'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { doc, onSnapshot } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import type { Game, Player, GameSettings } from '@/lib/types';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Users, Crown, Copy, Play, ArrowLeft, XCircle } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { useLanguage } from '@/context/language-context';
import { useToast } from '@/hooks/use-toast';
import { auth, db } from '@/lib/firebase';
import { updateGameSettings, startGame, leaveGame, joinGame, kickPlayer } from '@/lib/game-service';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { GlobalHeaderSettings } from '@/components/game/global-header-settings';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export default function LobbyPage() {
    const [game, setGame] = useState<Game | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [currentSettings, setCurrentSettings] = useState<GameSettings | null>(null);
    const [isStarting, setIsStarting] = useState(false);
    const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
    const [playerToKick, setPlayerToKick] = useState<Player | null>(null);
    const [isKicking, setIsKicking] = useState(false);
    const [showJoinModal, setShowJoinModal] = useState(false);
    const [playerName, setPlayerName] = useState('');
    const [isJoining, setIsJoining] = useState(false);
    const router = useRouter();
    const params = useParams();
    const gameId = params?.gameId as string;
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
                if (currentUser.displayName && !storedName) {
                    setPlayerName(currentUser.displayName);
                    localStorage.setItem('story-weaver-playerName', currentUser.displayName);
                }
            } else {
                router.push('/');
            }
        });
        return () => unsubscribe();
    }, [router]);

    useEffect(() => {
        if (!gameId || !user) return;

        const gameRef = doc(db, 'games', gameId);

        const unsubscribe = onSnapshot(gameRef, (docSnap) => {
            if (docSnap.exists()) {
                const gameData = docSnap.data() as Game;
                setGame(gameData);
                 if (!currentSettings) {
                    setCurrentSettings(gameData.settings || null);
                }

                if (gameData.status === 'playing') {
                    router.replace(`/game/${gameId}`);
                    return;
                }

                const isPlayer = gameData.players.some(p => p.id === user.uid);
                const isSpectator = gameData.spectators?.some(s => s.id === user.uid);
                if (!isPlayer && !isSpectator) {
                    setShowJoinModal(true);
                }

            } else {
                toast({
                    variant: 'destructive',
                    title: t('gameNotFoundErrorTitle'),
                    description: t('gameNotFoundErrorDescription'),
                });
                router.push('/');
            }
        }, (error) => {
            console.error('Error listening to game updates:', error);
            toast({
                variant: 'destructive',
                title: t('errorTitle'),
                description: 'Failed to connect to the game.',
            });
            router.push('/');
        });

        // Cleanup the listener when the component unmounts
        return () => unsubscribe();

    }, [gameId, user, router, t, toast, currentSettings]);

    const handleConfirmJoin = async () => {
        if (!playerName.trim() || !user) return;
        
        setIsJoining(true);
        localStorage.setItem('story-weaver-playerName', playerName.trim());

        const newPlayer: Player = {
            id: user.uid,
            name: playerName.trim(),
            score: 0,
            email: user.email
        };

        try {
            await joinGame(gameId, newPlayer);
            localStorage.setItem('story-weaver-activeGameId', gameId);
            setShowJoinModal(false);
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: t('errorJoiningGameTitle'),
                description: error.message || t('errorJoiningGameDescription'),
            });
            router.push('/');
        } finally {
            setIsJoining(false);
        }
    };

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

    const handleSettingsChange = (key: keyof GameSettings, value: number | boolean) => {
        setCurrentSettings((prev: any) => prev ? { ...prev, [key]: value } : null);
    }
    
    const handleSettingsCommit = async (key: keyof GameSettings, value: number | boolean) => {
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
    
        if (key === 'useMaxRounds' && isChecking) {
            newSettings.useRoundsAsStoryteller = false;
        }
        if (key === 'useRoundsAsStoryteller' && isChecking) {
            newSettings.useMaxRounds = false;
        }
    
        const activeCount = (newSettings.useMaxScore ? 1 : 0) + (newSettings.useMaxRounds ? 1 : 0) + (newSettings.useRoundsAsStoryteller ? 1 : 0);
        if (activeCount === 0 && !newSettings.noNewCardsMode) {
             toast({
                variant: 'destructive',
                title: t('winConditionErrorTitle'),
                description: t('winConditionErrorDescription'),
            });
            return; 
        }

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

    const handleVariantToggle = async (key: 'noNewCardsMode' | 'storytellerSeesAll') => {
        if (!currentSettings || !game) return;

        const isChecking = !currentSettings[key as keyof GameSettings];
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
    
        if (key === 'noNewCardsMode') {
            if (isChecking) {
                newSettings.useMaxScore = false;
                newSettings.useMaxRounds = false;
                newSettings.useRoundsAsStoryteller = false;
                updatePayload.useMaxScore = false;
                updatePayload.useMaxRounds = false;
                updatePayload.useRoundsAsStoryteller = false;
            } else {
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
            setCurrentSettings(currentSettings);
        }
    };
    
    const handleConfirmKick = async () => {
        if (!playerToKick || !user || !game) return;
        setIsKicking(true);
        try {
            await kickPlayer(game.id, user.uid, playerToKick.id);
            toast({
                title: 'Player Kicked',
                description: `${playerToKick.name} has been removed from the game.`,
            });
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Error Kicking Player',
                description: error.message || 'Could not kick the player.',
            });
        } finally {
            setPlayerToKick(null);
            setIsKicking(false);
        }
    };

    if (!game || !user || !currentSettings || showJoinModal) {
        return (
            <>
                <div className="flex h-screen w-full items-center justify-center bg-background">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="ml-4 text-lg">{t('joiningLobby')}</p>
                </div>
                <Dialog open={showJoinModal} onOpenChange={(isOpen) => !isOpen && router.push('/')}>
                    <DialogContent className="dialog-center-main" onInteractOutside={(e) => e.preventDefault()}>
                        <DialogHeader>
                            <DialogTitle>{t('whatIsYourName')}</DialogTitle>
                            <DialogDescription>
                                {t('enterYourNameToJoin')}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <Input
                                id="name"
                                value={playerName}
                                onChange={(e: any) => setPlayerName(e.target.value)}
                                className="col-span-3"
                                maxLength={12}
                                placeholder={t('yourNamePlaceholder')}
                            />
                        </div>
                        <DialogFooter>
                            <Button onClick={handleConfirmJoin} disabled={isJoining || !playerName.trim()}>
                                {isJoining ? <Loader2 className="animate-spin" /> : t('joinLobbyButton')}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </>
        );
    }
    
    const isHost = game.hostId === user.uid;

    return (
        <main className="relative flex min-h-screen w-full flex-col items-center bg-background font-body md:justify-center md:gap-8 md:p-8">
            <div 
              className="absolute inset-0 z-0 opacity-10 dark:opacity-20 bg-grid-slate-900/[0.04] bg-top [mask-image:linear-gradient(to_bottom,white,transparent)]"
            ></div>
            <header className="absolute top-4 left-4 right-4 flex justify-between items-center z-10">
                <Button variant="outline" size="sm" onClick={() => setIsLeaveConfirmOpen(true)}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    <span className="hidden md:inline">{t('leaveLobbyButton')}</span>
                    <span className="md:hidden sr-only">{t('leaveLobbyButton')}</span>
                </Button>
                <GlobalHeaderSettings />
            </header>

            <div className="relative z-10 flex flex-col md:flex-row md:items-start md:justify-center gap-8 w-full max-w-6xl mt-20 md:mt-0">
                <div className="w-full md:w-[60%] lg:w-[65%] md:order-2 flex flex-col gap-8">
                    <Card className="w-full shadow-2xl bg-card/80 backdrop-blur-sm">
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
                                <Button variant="ghost" size="icon" className="h-10 w-10 hover:bg-accent hover:text-accent-foreground" onClick={copyGameCode}>
                                    <Copy className="h-5 w-5" />
                                </Button>
                            </div>

                            {isHost && (
                                <div className="space-y-4 rounded-lg border bg-background/50 p-4">
                                    <h3 className="font-headline text-xl text-primary">{t('gameSettingsTitle')}</h3>
                                    
                                    <div className="pt-2">
                                        <h4 className="mb-4 text-sm font-medium text-muted-foreground">{t('winConditions')}</h4>
                                        <div className="grid grid-cols-1 gap-y-6">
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
                                                    <Label htmlFor="storytellerSeesAll" className="font-medium">
                                                        {t('storytellerSeesAllLabel')}
                                                    </Label>
                                                    <p className="text-xs text-muted-foreground">
                                                        {t('storytellerSeesAllDescription')}
                                                    </p>
                                                </div>
                                                <Checkbox
                                                    id="storytellerSeesAll"
                                                    checked={!!currentSettings.storytellerSeesAll}
                                                    onCheckedChange={() => handleVariantToggle('storytellerSeesAll')}
                                                    disabled={!isHost}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                </div>
                            )}

                            <div className="flex flex-col gap-2 mt-4">
                                {isHost && (
                                    <Button 
                                        onClick={handleStartGame} 
                                        className="w-full font-headline text-lg" 
                                        disabled={isStarting || game.players.length < 3}
                                    >
                                        {isStarting ? <Loader2 className="animate-spin" /> : <Play />}
                                        {isStarting ? t('startingGameButton') : `${t('startGameButton')} (${game.players.length} ${t('playersCount')})`}
                                    </Button>
                                )}
                            </div>
                            
                            {!isHost && (
                                <div className="text-center text-muted-foreground">
                                    <p>{t('waitingForHost')}</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
                
                <Card className="flex flex-col w-full md:w-[40%] lg:w-[35%] shadow-xl md:order-1 self-start bg-card/80 backdrop-blur-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center text-2xl font-headline">
                            <Users className="mr-2 h-6 w-6 text-primary"/>
                            {t('players')} ({game.players.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 flex-1 overflow-y-auto">
                        {game.players.map((player: Player) => (
                            <div key={player.id} className="group flex items-center gap-3 rounded-lg border bg-background/50 p-2">
                                <Avatar className="h-9 w-9 border border-ring">
                                    <AvatarFallback className={cn("text-card-foreground", player.avatarColor)}>{player.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <div className="flex items-center gap-2 overflow-hidden">
                                <p className="font-medium truncate">{player.name}</p>
                                {player.id === game.hostId && (
                                    <Crown className="h-4 w-4 text-yellow-500 shrink-0" />
                                )}
                                </div>
                                {isHost && player.id !== user.uid && (
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="ml-auto h-7 w-7 rounded-full opacity-0 group-hover:opacity-100"
                                                    onClick={() => setPlayerToKick(player)}
                                                >
                                                    <XCircle className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>{t('kickPlayerTooltip', { playerName: player.name })}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                )}
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>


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
            <AlertDialog open={!!playerToKick} onOpenChange={(open) => !open && setPlayerToKick(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('kickPlayerTitle', { playerName: playerToKick?.name })}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t('kickPlayerDescription', { playerName: playerToKick?.name })}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setPlayerToKick(null)}>{t('cancelButton')}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmKick} disabled={isKicking} className={buttonVariants({ variant: 'destructive' })}>
                             {isKicking ? <Loader2 className="animate-spin" /> : t('kickButton')}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </main>
    );
}
