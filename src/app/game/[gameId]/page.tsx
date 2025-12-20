
'use client';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { onSnapshot, doc } from 'firebase/firestore';
import { motion } from 'framer-motion';
import { Scoreboard } from '@/components/game/scoreboard';
import { GameTable } from '@/components/game/game-table';
import { PlayerHand } from '@/components/game/player-hand';
import { CardViewerDialog } from '@/components/game/card-viewer-dialog';
import type { Player, Card, Game, SubmittedCard } from '@/lib/types';
import { Button, buttonVariants } from '@/components/ui/button';
import { ArrowLeft, Loader2, Copy, Eye, EyeOff, Star } from 'lucide-react';
import { GameHeaderSettings } from '@/components/game/game-header-settings';
import { useLanguage } from '@/context/language-context';
import { auth, db } from '@/lib/firebase';
import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import { createGame, leaveGame, playerReadyForNextRound, updatePlayerName, getGame, submitPlayerCard, joinGame, kickPlayer } from '@/lib/game-service';
import { fullDeck } from '@/lib/card-deck';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn, shuffleArray } from '@/lib/utils';
import { Card as UICard, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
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

export default function GamePage() {
  const params = useParams();
  const gameId = params?.gameId as string;
  const [game, setGame] = useState<Game | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isSpectator, setIsSpectator] = useState(false);
  const [isGameCodeVisible, setIsGameCodeVisible] = useState(true);
  const [cardForSubmission, setCardForSubmission] = useState<Card | null>(null);
  const [viewingCard, setViewingCard] = useState<Card | null>(null);
  const [cardForVoting, setCardForVoting] = useState<SubmittedCard | null>(null);
  const [isSettingReady, setIsSettingReady] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [isUpdatingName, setIsUpdatingName] = useState(false);
  const [tableViewMode, setTableViewMode] = useState<'carousel' | 'scroll' | 'grid'>('carousel');
  const [isCreatingNewGame, setIsCreatingNewGame] = useState(false);
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
  const [showSpectatorModal, setShowSpectatorModal] = useState(false);
  const [spectatorName, setSpectatorName] = useState('');
  const [isJoiningAsSpectator, setIsJoiningAsSpectator] = useState(false);
  const [playerToKick, setPlayerToKick] = useState<Player | null>(null);
  const [isKicking, setIsKicking] = useState(false);

  const router = useRouter();
  const { t } = useLanguage();
  const { toast } = useToast();

  const currentPlayer = useMemo(() => game?.players.find((p: any) => p.id === user?.uid), [game, user]);
  const hand = useMemo(() => currentPlayer?.hand || [], [currentPlayer]);

  useEffect(() => {
    const storedName = localStorage.getItem('story-weaver-playerName');
    if (storedName) {
        setSpectatorName(storedName);
    }
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        if (!currentUser) {
            router.push('/');
        } else {
          if (currentUser.displayName && !storedName) {
            setSpectatorName(currentUser.displayName);
            localStorage.setItem('story-weaver-playerName', currentUser.displayName);
          }
        }
    });
    return () => unsubscribe();
  }, [router]);


  useEffect(() => {
    const storedMode = localStorage.getItem('story-weaver-tableViewMode');
    if (storedMode === 'carousel' || storedMode === 'scroll' || storedMode === 'grid') {
        setTableViewMode(storedMode as 'carousel' | 'scroll' | 'grid');
    }
  }, []);

  useEffect(() => {
    if (!gameId || !user) return;

    const gameRef = doc(db, 'games', gameId);

    const unsubscribe = onSnapshot(gameRef, (docSnap) => {
        if (docSnap.exists()) {
            const gameData = docSnap.data() as Game;

            const getCardDetails = (cardIdentifier: any): Card | undefined => {
                if (!cardIdentifier) return undefined;
                let cardId: string | undefined;
                if (typeof cardIdentifier === 'string') {
                    cardId = cardIdentifier;
                } else if (typeof cardIdentifier === 'object' && cardIdentifier !== null) {
                    cardId = cardIdentifier.id || cardIdentifier.cardId;
                }
                if (!cardId) return undefined;
                const fullCard = fullDeck.find(c => c.id === cardId);
                if (!fullCard) {
                    console.warn(`Card with ID "${cardId}" not found in fullDeck.`);
                    return undefined;
                }
                return fullCard;
            };

            const normalizedPlayers = gameData.players.map((player: any) => ({
                ...player,
                hand: player.hand?.map(getCardDetails).filter((c: any): c is Card => !!c)
            }));

            const normalizedSubmittedCards = gameData.submittedCards?.map((sc: any) => {
                const cardDetails = getCardDetails(sc.card);
                if (!cardDetails) return null;
                return { ...sc, card: cardDetails };
            }).filter((sc: any): sc is SubmittedCard & { card: Card } => !!sc?.card);
            
            const normalizedGame = { 
                ...gameData, 
                players: normalizedPlayers,
                submittedCards: normalizedSubmittedCards,
            };
            

            setGame(normalizedGame as Game);

            const isPlayerInGame = gameData.players.some(p => p.id === user.uid);
            const isUserSpectator = gameData.spectators?.some((s: any) => s.id === user.uid) ?? false;
            setIsSpectator(isUserSpectator);

            if (!isPlayerInGame && !isUserSpectator) {
                setShowSpectatorModal(true);
            }
            
        } else {
            toast({
              variant: 'destructive',
              title: t('gameNotFoundErrorTitle'),
              description: "The game you were in no longer exists.",
            });
            router.push('/');
        }
    }, (error) => {
        console.error('Error listening to game updates:', error);
        toast({
            variant: 'destructive',
            title: t('errorTitle'),
            description: 'Lost connection to the game.',
        });
        router.push('/');
    });

    return () => unsubscribe();
  }, [gameId, user, router, toast, t]);

  const playerIdsKey = useMemo(() => game?.players.map((p: any) => p.id).sort().join(',') ?? '', [game?.players]);
  const shuffledPlayerIds = useMemo(() => {
    if (!game?.players || game.players.length === 0) return [];
    return shuffleArray(game.players.map((p: any) => p.id));
  }, [playerIdsKey]);

  const orderedSubmittedCards = useMemo(() => {
      if (!game?.submittedCards) return [];
      const cardMap = new Map(game.submittedCards.map((sc: any) => [sc.playerId, sc]));
      return shuffledPlayerIds
          .map((playerId: any) => cardMap.get(playerId))
          .filter((card: any): card is SubmittedCard => !!card);
  }, [game?.submittedCards, shuffledPlayerIds]);


  const storyteller = game?.players.find((p: any) => p.isStoryteller);
  const amIPlayer = !!currentPlayer;
  
  const handleLeaveGame = async () => {
    if (!user) return;
    try {
        await leaveGame(gameId, user.uid);
        localStorage.removeItem('story-weaver-activeGameId');
        router.push('/');
    } catch (error) {
        console.error("Error leaving game:", error);
        toast({
            variant: 'destructive',
            title: t('errorTitle'),
            description: t('leaveGameError'),
        });
    }
  };
  
  const handleConfirmKick = async () => {
    if (!playerToKick || !user || !game) return;
    setIsKicking(true);
    try {
        await kickPlayer(game.id, user.uid, playerToKick.id);
        toast({
            title: t('playerKickedTitle'),
            description: t('playerKickedDescription', { playerName: playerToKick.name }),
        });
    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: t('kickPlayerErrorTitle'),
            description: error.message || t('kickPlayerErrorDescription'),
        });
    } finally {
        setPlayerToKick(null);
        setIsKicking(false);
    }
  };

  const handlePrepareSubmission = (card: Card) => {
    if (isHandDisabledForSubmission) {
      setViewingCard(card);
    } else {
      setCardForSubmission((prev: any) => prev?.id === card.id ? null : card);
    }
  };
  
  const handleViewCard = (card: Card) => {
    setViewingCard(card);
  };
  
  const copyGameCode = () => {
    if (!game?.gameCode) return;
    navigator.clipboard.writeText(game.gameCode.toUpperCase());
    toast({
        description: t('gameCodeCopied'),
    })
  }

  const handleTableCardClick = (cardData: SubmittedCard) => {
    if (!game || !user) return;

    if (game.roundState === 'VOTING') {
        if (amIStoryteller || isSpectator) {
            setViewingCard(cardData.card);
            return;
        }

        const hasVoted = !!game.votes?.some((v: any) => v.voterId === user.uid);
        if (hasVoted) {
            setViewingCard(cardData.card);
            return;
        }

        const isMyCard = cardData.playerId === user.uid;
        if (isMyCard) {
            setViewingCard(cardData.card);
            toast({
                variant: 'destructive',
                title: t('voteOwnCardError'),
            });
            return;
        }

        setCardForVoting(cardData);
        return; 
    }

    if (game.roundState === 'REVEAL' || game.roundState === 'PLAYER_SUBMISSIONS' || isSpectator) {
        setViewingCard(cardData.card);
        return;
    }
  };

  const handlePlayerReady = async () => {
    if (!user) return;
    setIsSettingReady(true);
    try {
        await playerReadyForNextRound(gameId, user.uid);
    } catch (error) {
        console.error("Error setting player ready:", error);
        toast({
            variant: 'destructive',
            title: t('errorTitle'),
            description: t('readyError'),
        });
    } finally {
        setIsSettingReady(false);
    }
  };

  const handleInitiateNameChange = () => {
      const currentPlayer = game?.players.find((p: any) => p.id === user?.uid) || game?.spectators?.find((s: any) => s.id === user?.uid);
      if (currentPlayer) {
          setNewName(currentPlayer.name);
          setIsEditingName(true);
      }
  };

  const handleConfirmNameChange = async () => {
      if (!user || !gameId) return;
      const trimmedName = newName.trim();

      if (trimmedName.length < 2 || trimmedName.length > 12) {
          toast({
              variant: 'destructive',
              title: t('invalidNameTitle'),
              description: t('invalidNameDescription'),
          });
          return;
      }

      setIsUpdatingName(true);
      try {
          await updatePlayerName(gameId, user.uid, trimmedName);
          localStorage.setItem('story-weaver-playerName', trimmedName);
          setIsEditingName(false);
          toast({ description: t('nameUpdated') });
      } catch (error) {
          console.error("Error updating name:", error);
          toast({
              variant: 'destructive',
              title: t('errorTitle'),
              description: error instanceof Error ? error.message : t('nameUpdateError'),
          });
      } finally {
          setIsUpdatingName(false);
      }
  };

  const handleTableViewModeChange = () => {
    setTableViewMode((prevMode: any) => {
      const newMode = prevMode === 'carousel' ? 'scroll' : prevMode === 'scroll' ? 'grid' : 'carousel';
      localStorage.setItem('story-weaver-tableViewMode', newMode);
      return newMode;
    });
  };

  const handleNewGame = async () => {
    if (!user) return;
    const hostPlayer = game?.players.find((p: any) => p.id === user.uid);
    if (!hostPlayer) {
        console.error("Current user is not a player in the finished game.");
        toast({
            variant: 'destructive',
            title: t('errorTitle'),
            description: "Could not find your player data to create a new game.",
        });
        return;
    }

    setIsCreatingNewGame(true);

    const newPlayerInfo: Player = {
        id: hostPlayer.id,
        name: hostPlayer.name,
        score: 0,
        email: hostPlayer.email,
    };

    try {
        const newGameId = await createGame(newPlayerInfo);
        localStorage.setItem('story-weaver-activeGameId', newGameId);
        router.push(`/lobby/${newGameId}`);
    } catch (error) {
        console.error("Error creating new game:", error);
        toast({
            variant: 'destructive',
            title: t('errorCreatingGameTitle'),
            description: t('errorCreatingGameDescription'),
        });
        setIsCreatingNewGame(false);
    }
  };

  const handleConfirmJoinAsSpectator = async () => {
    if (!spectatorName.trim() || !user) return;
    
    setIsJoiningAsSpectator(true);
    localStorage.setItem('story-weaver-playerName', spectatorName.trim());

    const newSpectator: Player = {
        id: user.uid,
        name: spectatorName.trim(),
        score: 0,
        email: user.email,
    };

    try {
        await joinGame(gameId, newSpectator);
        localStorage.setItem('story-weaver-activeGameId', gameId);
        setShowSpectatorModal(false);
    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: t('errorJoiningGameTitle'),
            description: error.message || t('errorJoiningGameDescription'),
        });
        router.push('/');
    } finally {
        setIsJoiningAsSpectator(false);
    }
  };

  const handleNavigateHandSubmission = (direction: 'prev' | 'next') => {
    if (!cardForSubmission || !hand || hand.length === 0) return;
    const currentCardIndex = hand.findIndex((c: any) => c.id === cardForSubmission.id);
    if (currentCardIndex === -1) return;

    const nextIndex = (direction === 'next')
      ? (currentCardIndex + 1) % hand.length
      : (currentCardIndex - 1 + hand.length) % hand.length;
    
    setCardForSubmission(hand[nextIndex]);
  };
  
  const handleNavigateHandView = (direction: 'prev' | 'next') => {
    if (!viewingCard || !hand || hand.length === 0) return;
    const currentCardIndex = hand.findIndex((c: any) => c.id === viewingCard.id);
    if (currentCardIndex === -1) return;

    const nextIndex = (direction === 'next')
      ? (currentCardIndex + 1) % hand.length
      : (currentCardIndex - 1 + hand.length) % hand.length;
    
    setViewingCard(hand[nextIndex]);
  };
  
  const handleNavigateTable = (direction: 'prev' | 'next') => {
      if (!cardForVoting || !orderedSubmittedCards || orderedSubmittedCards.length === 0) return;
      
      const currentCardIndex = orderedSubmittedCards.findIndex((sc: any) => sc.card.id === cardForVoting.card.id);
      if (currentCardIndex === -1) return;
  
      const nextIndex = (direction === 'next')
          ? (currentCardIndex + 1) % orderedSubmittedCards.length
          : (currentCardIndex - 1 + orderedSubmittedCards.length) % orderedSubmittedCards.length;
      
      setCardForVoting(orderedSubmittedCards[nextIndex]);
  };
  
  const handleNavigateTableView = (direction: 'prev' | 'next') => {
      if (!viewingCard || !orderedSubmittedCards || orderedSubmittedCards.length === 0) return;
      const currentIdx = orderedSubmittedCards.findIndex((sc: any) => sc.card.id === viewingCard.id);
      if (currentIdx === -1) return;
      const nextIdx = (direction === 'next' ? currentIdx + 1 : currentIdx - 1 + orderedSubmittedCards.length) % orderedSubmittedCards.length;
      setViewingCard(orderedSubmittedCards[nextIdx].card);
  };

  if (!game || !user || (!amIPlayer && !isSpectator)) {
    return (
      <>
        <div className="flex h-screen w-full items-center justify-center bg-background">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="ml-2">{t('enteringGameMessage')}</p>
        </div>
        <Dialog open={showSpectatorModal} onOpenChange={(isOpen) => !isOpen && router.push('/')}>
            <DialogContent className="dialog-center-main" onInteractOutside={(e) => e.preventDefault()}>
                <DialogHeader>
                    <DialogTitle>{t('whatIsYourName')}</DialogTitle>
                    <DialogDescription>
                        {t('enterYourNameToSpectate')}
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <Input
                        id="name"
                        value={spectatorName}
                        onChange={(e: any) => setSpectatorName(e.target.value)}
                        className="col-span-3"
                        maxLength={12}
                        placeholder={t('yourNamePlaceholder')}
                    />
                </div>
                <DialogFooter>
                    <Button onClick={handleConfirmJoinAsSpectator} disabled={isJoiningAsSpectator || !spectatorName.trim()}>
                        {isJoiningAsSpectator ? <Loader2 className="animate-spin" /> : t('joinAsSpectatorButton')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
      </>
    );
  }

  
  if (game.status === 'finished') {
    const sortedPlayers = [...game.players].sort((a, b) => b.score - a.score);
    
    const playersWithRank: (Player & { rank: number })[] = [];
    let lastScore = -1;
    let currentRank = 0;
    sortedPlayers.forEach((player, index) => {
        if (player.score !== lastScore) {
            currentRank = index + 1;
        }
        playersWithRank.push({ ...player, rank: currentRank });
        lastScore = player.score;
    });

    const winners = playersWithRank.filter(p => p.rank === 1);
    const winnerAnnouncement = winners.length > 1
        ? t('tieAnnouncement', { winnerNames: winners.map(w => w.name).join(' & '), winnerScore: winners.length > 0 ? winners[0].score : 0 })
        : t('winnerAnnouncement', { winnerName: winners.length > 0 ? winners[0].name : '', winnerScore: winners.length > 0 ? winners[0].score : 0 });
    
    const isHost = user?.uid === game.hostId;

    return (
        <div className="flex flex-col h-screen w-full items-center justify-center bg-background gap-4 p-4 text-center">
            <div 
              className="absolute inset-0 z-0 opacity-10 dark:opacity-20 bg-grid-slate-900/[0.04] bg-top [mask-image:linear-gradient(to_bottom,white,transparent)]"
            ></div>
            <h1 className="font-headline text-primary text-[clamp(2.5rem,5vw,3.75rem)] z-10">{t('gameOverTitle')}</h1>
            <p className="mb-4 text-[clamp(1.25rem,3vw,1.875rem)] z-10">{winnerAnnouncement}</p>
            
            <UICard className="w-full max-w-md p-4 animate-fade-in z-10 bg-card/80 backdrop-blur-sm">
                <CardHeader className="p-2 pb-4">
                    <CardTitle className="text-center font-headline text-[clamp(1.5rem,3vw,1.875rem)]">{t('finalScores')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 p-2">
                    {playersWithRank.map((player) => (
                         <motion.div 
                            key={player.id} 
                            layout="position" 
                            transition={{ duration: 0.5, type: 'spring' }}
                            className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                        >
                            <div className="flex items-center gap-4">
                                <span className={cn(
                                    "font-bold w-8 text-center text-[clamp(1rem,1.5vw,1.25rem)]",
                                    player.rank === 1 && "text-yellow-400",
                                    player.rank === 2 && "text-slate-400",
                                    player.rank === 3 && "text-amber-600"
                                )}>
                                    #{player.rank}
                                </span>
                                <Avatar className="h-10 w-10 border border-ring">
                                    <AvatarFallback className={cn("text-card-foreground", player.avatarColor)}>{player.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <p className="font-medium text-[clamp(1rem,1.5vw,1.25rem)]">{player.name}</p>
                            </div>
                            <div className="flex items-center gap-2 font-bold text-[clamp(1rem,1.5vw,1.25rem)]">
                                <Star className="h-5 w-5 text-yellow-500" />
                                <span>{player.score}</span>
                            </div>
                        </motion.div>
                    ))}
                </CardContent>
            </UICard>
            <div className="flex gap-4 z-10">
                {isHost && (
                    <Button onClick={handleNewGame} disabled={isCreatingNewGame} className="mt-4">
                        {isCreatingNewGame ? <Loader2 className="animate-spin" /> : t('newGameButton')}
                    </Button>
                )}
                <Button onClick={() => router.push('/')} className="mt-4">
                    {t('backToHomeButton')}
                </Button>
            </div>
        </div>
    );
  }


  const amIStoryteller = !!currentPlayer?.isStoryteller;
  const hasSubmittedCard = !!game.submittedCards?.some((c: any) => c.playerId === user.uid);
  const hasVoted = !!game.votes?.some((v: any) => v.voterId === user.uid);
  
  const isHandDisabledForSubmission = hasSubmittedCard || (amIStoryteller && !!game.prompt) || (!amIStoryteller && !game.prompt) || game.roundState === 'REVEAL' || game.roundState === 'VOTING';
  const isHandDimmed = game.roundState === 'VOTING' || game.roundState === 'REVEAL';

  return (
    <div className="flex flex-col md:flex-row h-screen w-full bg-background font-body">
      <Scoreboard 
        players={game.players} 
        hostId={game.hostId}
        spectators={game.spectators} 
        submittedCards={game.submittedCards}
        votes={game.votes}
        readyForNextRound={game.readyForNextRound}
        currentUserId={user.uid}
        onEditName={handleInitiateNameChange}
        onKickPlayer={setPlayerToKick}
        roundPoints={game.roundPoints}
        roundState={game.roundState}
      />
      <main className="flex flex-1 flex-col overflow-y-hidden">
        <header className="grid grid-cols-3 items-center w-full shrink-0 border-b bg-background p-2 md:p-4 z-10">
            <div className="flex justify-start">
                <Button variant="outline" size="sm" onClick={() => setIsLeaveConfirmOpen(true)}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    <span className="hidden md:inline">{t('leaveGameButton')}</span>
                    <span className="md:hidden sr-only">{t('leaveGameButton')}</span>
                </Button>
            </div>
            <div className="flex flex-col items-center justify-center gap-2">
                <div className="flex h-10 items-center justify-center gap-1 rounded-lg border bg-muted px-2">
                    <p className="hidden md:inline text-xs font-medium text-muted-foreground">{t('gameCodeLabel')}</p>
                    <p className="font-bold tracking-widest text-foreground px-2 text-[clamp(1rem,2vw,1.25rem)]">
                        {isGameCodeVisible ? game.gameCode.toUpperCase() : '****'}
                    </p>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setIsGameCodeVisible(!isGameCodeVisible)}>
                        {isGameCodeVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        <span className="sr-only">{t('toggleGameCodeVisibility')}</span>
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={copyGameCode}>
                        <Copy className="h-4 w-4" />
                    </Button>
                </div>
            </div>
            <div className="flex justify-end items-center gap-2">
                 <GameHeaderSettings 
                    tableViewMode={tableViewMode}
                    onTableViewModeChange={handleTableViewModeChange}
                 />
            </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-[clamp(1rem,2vw,2rem)]">
            <GameTable 
              gameId={gameId}
              storyteller={storyteller}
              amIStoryteller={amIStoryteller}
              prompt={game.prompt}
              submittedCards={orderedSubmittedCards}
              votes={game.votes}
              roundPoints={game.roundPoints}
              players={game.players}
              isSpectator={isSpectator}
              roundState={game.roundState}
              userId={user.uid}
              onCardClick={handleTableCardClick}
              hasVoted={hasVoted}
              onPlayerReady={handlePlayerReady}
              isSettingReady={isSettingReady}
              readyForNextRound={game.readyForNextRound}
              tableViewMode={tableViewMode}
              storytellerSeesAll={game.settings?.storytellerSeesAll ?? false}
            />
            {!isSpectator && !currentPlayer?.isBot && (
              <>
                <PlayerHand 
                  cards={hand}
                  selectedCard={cardForSubmission}
                  onSelectCard={handlePrepareSubmission}
                  onViewCard={handleViewCard}
                  disabled={isHandDisabledForSubmission}
                  isDimmed={isHandDimmed}
                />
                <CardViewerDialog 
                  card={cardForSubmission}
                  isOpen={!!cardForSubmission}
                  onOpenChange={(open) => { if (!open) setCardForSubmission(null) }}
                  isStoryteller={amIStoryteller}
                  gameId={gameId}
                  promptSubmitted={!!game.prompt}
                  userId={user.uid}
                  isCardSubmitted={hasSubmittedCard}
                  cardList={hand}
                  onNavigate={handleNavigateHandSubmission}
                />
                 <CardViewerDialog
                  isOpen={!!cardForVoting}
                  onOpenChange={(open) => { if (!open) setCardForVoting(null); }}
                  isVotingSession={true}
                  submittedCardForVote={cardForVoting}
                  card={cardForVoting?.card ?? null}
                  hasVoted={hasVoted}
                  isStoryteller={amIStoryteller}
                  gameId={gameId}
                  userId={user.uid}
                  cardList={orderedSubmittedCards}
                  onNavigate={handleNavigateTable}
                  isCardSubmitted={false}
                  promptSubmitted={false}
                />
              </>
            )}
            <CardViewerDialog
              card={viewingCard}
              isOpen={!!viewingCard}
              onOpenChange={(open) => { if (!open) setViewingCard(null); }}
              viewOnly={true}
              isStoryteller={amIStoryteller} 
              gameId={gameId} 
              promptSubmitted={false} 
              userId={user.uid} 
              isCardSubmitted={false}
              cardList={hand.length > 0 ? hand : orderedSubmittedCards.map(sc => sc.card)}
              onNavigate={hand.length > 0 ? handleNavigateHandView : handleNavigateTableView}
            />
        </div>
      </main>
      
      <Dialog open={isEditingName} onOpenChange={setIsEditingName}>
          <DialogContent className="dialog-center-main">
              <DialogHeader>
                  <DialogTitle>{t('changeNameTitle')}</DialogTitle>
                  <DialogDescription>
                      {t('changeNameDescription')}
                  </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                  <Input
                      id="name"
                      value={newName}
                      onChange={(e: any) => setNewName(e.target.value)}
                      className="col-span-3"
                      maxLength={12}
                  />
              </div>
              <DialogFooter>
                  <Button onClick={() => setIsEditingName(false)} className="border bg-background hover:bg-accent hover:text-accent-foreground">{t('cancelButton')}</Button>
                  <Button onClick={handleConfirmNameChange} disabled={isUpdatingName}>
                      {isUpdatingName ? <Loader2 className="animate-spin" /> : t('saveChangesButton')}
                  </Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>

      <AlertDialog open={isLeaveConfirmOpen} onOpenChange={setIsLeaveConfirmOpen}>
        <AlertDialogContent className="dialog-center-main">
            <AlertDialogHeader>
                <AlertDialogTitle>{t('leaveGameConfirmTitle')}</AlertDialogTitle>
                <AlertDialogDescription>
                    {t('leaveGameConfirmDescription')}
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>{t('cancelButton')}</AlertDialogCancel>
                <AlertDialogAction onClick={handleLeaveGame} className={buttonVariants({ variant: 'destructive' })}>{t('leaveButton')}</AlertDialogAction>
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
    </div>
  );
}
