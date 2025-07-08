'use client';
import { useState, useEffect, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Scoreboard } from '@/components/game/scoreboard';
import { GameTable } from '@/components/game/game-table';
import { PlayerHand } from '@/components/game/player-hand';
import { CardViewerDialog } from '@/components/game/card-viewer-dialog';
import type { Player, Card, Game, SubmittedCard } from '@/lib/types';
import { Button, buttonVariants } from '@/components/ui/button';
import { ArrowLeft, Loader2, Copy, Eye, EyeOff, Star } from 'lucide-react';
import { LanguageToggle } from '@/components/language-toggle';
import { ThemeToggle } from '@/components/theme-toggle';
import { useLanguage } from '@/context/language-context';
import { auth } from '@/lib/firebase';
import { getGame, createGame, leaveGame, botSubmitCard, botVote, playerReadyForNextRound, botReadyForNextRound, updatePlayerName } from '@/lib/game-service';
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
  const [isSpectator, setIsSpectator] = useState(false);
  const [isGameCodeVisible, setIsGameCodeVisible] = useState(true);
  const [cardForSubmission, setCardForSubmission] = useState<Card | null>(null);
  const [viewingCard, setViewingCard] = useState<Card | null>(null);
  const [cardForVoting, setCardForVoting] = useState<SubmittedCard | null>(null);
  const [isBotSubmitting, setIsBotSubmitting] = useState(false);
  const [isBotVoting, setIsBotVoting] = useState(false);
  const [isBotGettingReady, setIsBotGettingReady] = useState(false);
  const [isSettingReady, setIsSettingReady] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [isUpdatingName, setIsUpdatingName] = useState(false);
  const [tableViewMode, setTableViewMode] = useState<'carousel' | 'scroll' | 'grid'>('carousel');
  const [isCreatingNewGame, setIsCreatingNewGame] = useState(false);
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
  const router = useRouter();
  const { t } = useLanguage();
  const { toast } = useToast();
  const user = auth.currentUser;

  useEffect(() => {
    const storedMode = localStorage.getItem('story-weaver-tableViewMode');
    if (storedMode === 'carousel' || storedMode === 'scroll' || storedMode === 'grid') {
        setTableViewMode(storedMode as 'carousel' | 'scroll' | 'grid');
    }
  }, []);

  useEffect(() => {
    if (!gameId) return;

    let intervalId: ReturnType<typeof setInterval>;
    let isActive = true;

    const pollGame = async () => {
      if (!isActive) return;

      try {
        const gameData = await getGame(gameId);
        if (gameData && isActive) {
          // --- BULLETPROOF NORMALIZATION LOGIC ---
          // This logic ensures that no matter the format of the card data from Firestore,
          // we always end up with a complete Card object with a valid imageUrl.
          const getCardDetails = (cardIdentifier: any): Card | undefined => {
              if (!cardIdentifier) return undefined;
          
              let cardId: string | undefined;
          
              if (typeof cardIdentifier === 'string') {
                  // Handles old format where hand was an array of strings: ['c001', 'c002']
                  cardId = cardIdentifier;
              } else if (typeof cardIdentifier === 'object' && cardIdentifier !== null) {
                  // Handles new format: { id: 'c001', imageUrl: '...' }
                  // Also tolerates a potential old format for submitted cards: { cardId: 'c001' }
                  cardId = cardIdentifier.id || cardIdentifier.cardId;
              }
          
              if (!cardId) return undefined;
              
              // Find the full card object from our definitive local source of truth.
              const fullCard = fullDeck.find(c => c.id === cardId);
              if (!fullCard) {
                  console.warn(`Card with ID "${cardId}" not found in fullDeck.`);
                  return undefined;
              }
              return fullCard;
          };

          const normalizedPlayers = gameData.players.map((player: any) => ({
              ...player,
              // Ensure every card in every player's hand is a full Card object.
              hand: player.hand?.map(getCardDetails).filter((c: any): c is Card => !!c)
          }));

          const normalizedSubmittedCards = gameData.submittedCards?.map((sc: any) => {
              const cardDetails = getCardDetails(sc.card);
              if (!cardDetails) return null; // If card can't be found, filter it out.
              return {
                  ...sc,
                  card: cardDetails
              };
          }).filter((sc: any): sc is SubmittedCard & { card: Card } => !!sc?.card);
          
          const normalizedGame = { 
              ...gameData, 
              players: normalizedPlayers,
              submittedCards: normalizedSubmittedCards,
          };
          // --- END NORMALIZATION ---

          setGame(normalizedGame as Game);

          if (user) {
              const isUserSpectator = gameData.spectators?.some((s: any) => s.id === user.uid) ?? false;
              setIsSpectator(isUserSpectator);
          }
        } else if (!gameData && isActive) {
          console.error('Game not found');
          // Handle game not found
        }
      } catch (error) {
        if (isActive) {
          console.error('Error fetching game:', error);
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
  }, [gameId, user]);

  const playerIdsKey = useMemo(() => game?.players.map((p: any) => p.id).sort().join(',') ?? '', [game?.players]);
  const shuffledPlayerIds = useMemo(() => {
    if (!game?.players || game.players.length === 0) return [];
    return shuffleArray(game.players.map((p: any) => p.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerIdsKey]);

  const orderedSubmittedCards = useMemo(() => {
      if (!game?.submittedCards) return [];
      const cardMap = new Map(game.submittedCards.map((sc: any) => [sc.playerId, sc]));
      return shuffledPlayerIds
          .map((playerId: any) => cardMap.get(playerId))
          .filter((card: any): card is SubmittedCard => !!card);
  }, [game?.submittedCards, shuffledPlayerIds]);


  const storyteller = game?.players.find((p: any) => p.isStoryteller);
  const currentPlayer = game?.players.find((p: any) => p.id === user?.uid);
  const amIPlayer = !!currentPlayer;
  const hand = currentPlayer?.hand || [];
  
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

    // During VOTING phase
    if (game.roundState === 'VOTING') {
        // Storyteller and spectators can just view the card
        if (amIStoryteller || isSpectator) {
            setViewingCard(cardData.card);
            return;
        }

        const hasVoted = !!game.votes?.some((v: any) => v.voterId === user.uid);
        if (hasVoted) {
            // Already voted, so just view the card.
            setViewingCard(cardData.card);
            return;
        }

        const isMyCard = cardData.playerId === user.uid;
        if (isMyCard) {
            // It's their own card, they can't vote for it, so just view it and show a toast.
            setViewingCard(cardData.card);
            toast({
                variant: 'destructive',
                title: t('voteOwnCardError'),
            });
            return;
        }

        // If all checks pass, open the voting dialog.
        setCardForVoting(cardData);
        return; 
    }

    // During REVEAL phase (or any other time cards are revealed)
    // Anyone can view a card after it has been revealed.
    if (game.roundState === 'REVEAL') {
        setViewingCard(cardData.card);
        return;
    }
    
    // Fallback for storyteller or spectator to view cards during submission phase.
    if (amIStoryteller || isSpectator) {
        setViewingCard(cardData.card);
        return;
    }
  };

  const handleBotSubmitCard = async () => {
    if (!game) return;
    setIsBotSubmitting(true);
    try {
      await botSubmitCard(gameId);
      toast({
        title: t('testSuccess'),
        description: t('botSubmitSuccess'),
      });
    } catch (error) {
      console.error("Error with bot submission:", error);
      toast({
        variant: 'destructive',
        title: t('testError'),
        description: error instanceof Error ? error.message : t('botSubmitError'),
      });
    } finally {
      setIsBotSubmitting(false);
    }
  };

  const handleBotVote = async () => {
    if (!game) return;
    setIsBotVoting(true);
    try {
      await botVote(gameId);
       toast({
        title: t('testSuccess'),
        description: t('botVoteSuccess'),
      });
    } catch (error) {
      console.error("Error with bot voting:", error);
      toast({
        variant: 'destructive',
        title: t('testError'),
        description: error instanceof Error ? error.message : t('botVoteError'),
      });
    } finally {
      setIsBotVoting(false);
    }
  };
  
  const handleBotReady = async () => {
    if (!game) return;
    setIsBotGettingReady(true);
    try {
      await botReadyForNextRound(gameId);
       toast({
        title: t('testSuccess'),
        description: t('botReadySuccess'),
      });
    } catch (error) {
      console.error("Error with bot readying for next round:", error);
      toast({
        variant: 'destructive',
        title: t('testError'),
        description: error instanceof Error ? error.message : t('botReadyError'),
      });
    } finally {
      setIsBotGettingReady(false);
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

      if (trimmedName.length < 3 || trimmedName.length > 12) {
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

    const newPlayer: Player = {
        id: user.uid,
        name: hostPlayer.name,
        score: 0,
    };

    try {
        const newGameId = await createGame(newPlayer);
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

  // Card navigation handlers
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


  if (!game || !user) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!amIPlayer && !isSpectator) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="ml-2">{t('enteringGameMessage')}</p>
      </div>
    );
  }
  
  if (game.status === 'finished') {
    const rankedPlayers = [...game.players].sort((a, b) => b.score - a.score);
    
    const playersWithRank: (Player & { rank: number })[] = [];
    let lastScore = -1;
    let currentRank = 0;
    rankedPlayers.forEach((player, index) => {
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
            <h1 className="font-headline text-primary text-[clamp(2.5rem,5vw,3.75rem)]">{t('gameOverTitle')}</h1>
            <p className="mb-4 text-[clamp(1.25rem,3vw,1.875rem)]">{winnerAnnouncement}</p>
            
            <UICard className="w-full max-w-md p-4 animate-fade-in">
                <CardHeader className="p-2 pb-4">
                    <CardTitle className="text-center font-headline text-[clamp(1.5rem,3vw,1.875rem)]">{t('finalScores')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 p-2">
                    {playersWithRank.map((player) => (
                        <div key={player.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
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
                        </div>
                    ))}
                </CardContent>
            </UICard>
            {isHost ? (
                <Button onClick={handleNewGame} disabled={isCreatingNewGame} className="mt-4">
                    {isCreatingNewGame ? <Loader2 className="animate-spin" /> : t('newGameButton')}
                </Button>
            ) : (
                <Button onClick={() => router.push('/')} className="mt-4">
                    {t('backToHomeButton')}
                </Button>
            )}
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
        roundPoints={game.roundPoints}
        roundState={game.roundState}
      />
      <main className="flex flex-1 flex-col overflow-y-hidden">
        <header className="grid grid-cols-3 items-center w-full shrink-0 border-b bg-background p-[clamp(1rem,2vw,2rem)] z-10">
            <div className="flex justify-start">
                <Button variant="outline" className="hidden md:inline-flex" onClick={() => setIsLeaveConfirmOpen(true)}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    {t('leaveGameButton')}
                </Button>
                <Button variant="outline" size="icon" className="md:hidden" onClick={() => setIsLeaveConfirmOpen(true)}>
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">{t('leaveGameButton')}</span>
                </Button>
            </div>
            <div className="flex flex-col items-center justify-center gap-2">
                <div className="flex h-10 items-center justify-center gap-1 rounded-lg border bg-muted px-2">
                    <p className="hidden md:inline text-xs font-medium text-muted-foreground">{t('gameCodeLabel')}</p>
                    <p className="font-bold tracking-widest text-foreground px-2 text-[clamp(1rem,2vw,1.25rem)]">
                        {isGameCodeVisible ? game.gameCode.toUpperCase() : '****'}
                    </p>
                    <Button className="h-7 w-7" onClick={() => setIsGameCodeVisible(!isGameCodeVisible)}>
                        {isGameCodeVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        <span className="sr-only">{t('toggleGameCodeVisibility')}</span>
                    </Button>
                    <Button className="h-7 w-7" onClick={copyGameCode}>
                        <Copy className="h-4 w-4" />
                    </Button>
                </div>
                <div className="flex-wrap gap-2 justify-center hidden">
                    <Button onClick={handleBotSubmitCard} className="bg-secondary text-secondary-foreground hover:bg-secondary/80 h-9 rounded-md px-3" disabled={isBotSubmitting || game.roundState !== 'PLAYER_SUBMISSIONS'}>
                        {isBotSubmitting ? <Loader2 className="animate-spin" /> : t('botSubmitCardButton')}
                    </Button>
                    <Button onClick={handleBotVote} className="border bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3" disabled={isBotVoting || game.roundState !== 'VOTING'}>
                        {isBotVoting ? <Loader2 className="animate-spin" /> : t('botVoteButton')}
                    </Button>
                    <Button onClick={handleBotReady} className="bg-secondary text-secondary-foreground hover:bg-secondary/80 h-9 rounded-md px-3" disabled={isBotGettingReady || game.roundState !== 'REVEAL'}>
                        {isBotGettingReady ? <Loader2 className="animate-spin" /> : t('botNextRoundButton')}
                    </Button>
                </div>
            </div>
            <div className="flex justify-end items-center gap-2">
                <LanguageToggle />
                <ThemeToggle />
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
              onTableViewModeChange={handleTableViewModeChange}
              storytellerSeesAll={game.settings?.storytellerSeesAll ?? false}
            />
            {!isSpectator && (
              <>
                <PlayerHand 
                  cards={hand}
                  selectedCard={cardForSubmission}
                  onSelectCard={handlePrepareSubmission}
                  onViewCard={handleViewCard}
                  disabled={isHandDisabledForSubmission}
                  isDimmed={isHandDimmed}
                />
                {/* Dialog for submitting a card from hand */}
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
                 {/* Dialog for voting on a card from the table */}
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
                  // Unused props for this mode
                  isCardSubmitted={false}
                  promptSubmitted={false}
                />
              </>
            )}
            {/* Dialog for just viewing a card. Now available to spectators. */}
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
              cardList={
                  (isSpectator || (amIStoryteller && game.roundState !== 'STORYTELLER_PROMPT'))
                  ? orderedSubmittedCards.map((sc: any) => sc.card) 
                  : hand
              }
              onNavigate={
                  (isSpectator || (amIStoryteller && game.roundState !== 'STORYTELLER_PROMPT'))
                  ? handleNavigateTableView
                  : handleNavigateHandView
              }
            />
        </div>
      </main>
      
      {/* Name change dialog */}
      <Dialog open={isEditingName} onOpenChange={setIsEditingName}>
          <DialogContent>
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

      {/* Leave game confirmation dialog */}
      <AlertDialog open={isLeaveConfirmOpen} onOpenChange={setIsLeaveConfirmOpen}>
        <AlertDialogContent>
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
    </div>
  );
}
