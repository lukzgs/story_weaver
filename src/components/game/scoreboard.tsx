
'use client';
import type { Player, SubmittedCard, Vote, Game } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Crown, CheckCircle, BookOpen, FastForward, Pencil, Star, XCircle } from 'lucide-react';
import { useLanguage } from '@/context/language-context';
import { cn } from '@/lib/utils';
import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { Button } from '../ui/button';

export function Scoreboard({ players, spectators, submittedCards, votes, hostId, readyForNextRound, currentUserId, onEditName, onKickPlayer, roundPoints, roundState }: { 
    players: Player[]; 
    spectators?: Player[], 
    submittedCards?: SubmittedCard[], 
    votes?: Vote[], 
    hostId: string, 
    readyForNextRound?: string[],
    currentUserId: string,
    onEditName: () => void,
    onKickPlayer: (player: Player) => void,
    roundPoints?: { [playerId: string]: number };
    roundState?: Game['roundState'];
}) {
  const { t } = useLanguage();
  const isHost = currentUserId === hostId;

    const sortedPlayers = useMemo(() => {
        // Create a copy of the players array to avoid mutating the original prop.
        // Sort by score in descending order.
        return [...players].sort((a, b) => b.score - a.score);
    }, [players]);

  return (
    <aside className="w-full shrink-0 md:w-[clamp(18rem,28vw,22rem)] lg:w-[clamp(16rem,20vw,24rem)] md:h-full bg-card border-b md:border-r md:border-b-0 p-2 md:p-4 flex flex-col gap-4 overflow-y-auto max-h-[35vh] md:max-h-full">
      <div>
        <h2 className="hidden font-headline text-center text-primary md:block text-2xl">{t('scoreboardTitle')}</h2>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-1 gap-2 md:gap-3 md:mt-4">
          {sortedPlayers.map((player) => {
            const hasSubmitted = submittedCards?.some(sc => sc.playerId === player.id);
            const hasVoted = votes?.some(v => v.voterId === player.id);
            const isReady = readyForNextRound?.includes(player.id);
            const isCurrentUser = player.id === currentUserId;
            const pointsGained = roundPoints?.[player.id] ?? 0;
            const showPointsGained = roundState === 'REVEAL' && pointsGained > 0;

            return (
              <motion.div 
                key={player.id} 
                layout="position" 
                transition={{ duration: 0.5, type: 'spring' }}
                className="group p-2 md:p-3 bg-background/50 rounded-lg flex items-center gap-2 md:gap-3 border h-16 md:h-auto"
              >
                <Avatar className="size-[clamp(2rem,4vw,3rem)] border border-ring">
                  <AvatarImage src={player.avatar} />
                  <AvatarFallback className={cn("text-card-foreground", player.avatarColor)}>{player.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden">
                  <div className="flex items-center gap-1.5">
                    <p className="font-bold truncate text-[clamp(0.875rem,1.5vw,1.125rem)]">{player.name}</p>
                    {isCurrentUser && (
                        <button onClick={onEditName} className="text-muted-foreground hover:text-foreground transition-colors shrink-0" title={t('editNameTooltip')}>
                            <Pencil className="size-[clamp(0.75rem,1.2vw,1rem)]" />
                            <span className="sr-only">{t('editNameSr')}</span>
                        </button>
                    )}
                    {player.id === hostId && (
                        <Crown className="text-yellow-500 shrink-0 size-[clamp(1rem,1.5vw,1.25rem)]" />
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-muted-foreground text-[clamp(0.75rem,1.2vw,1.125rem)]">
                    <Star className="size-[clamp(0.875rem,1.2vw,1.125rem)]" />
                    <span>{player.score}</span>
                     {showPointsGained && (
                      <span className="ml-2 font-bold text-green-500 animate-fade-in">
                          +{pointsGained}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 ml-auto">
                   {isHost && !isCurrentUser && (
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 rounded-full opacity-0 group-hover:opacity-100"
                                        onClick={() => onKickPlayer(player)}
                                    >
                                        <XCircle className="h-4 w-4 text-destructive" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent side="right">
                                    <p>{t('kickPlayerTooltip', { playerName: player.name })}</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    )}
                  {player.isStoryteller && (
                    <div title={t('storytellerLabel')}>
                      <BookOpen className="text-primary size-[clamp(1rem,1.5vw,1.25rem)]" />
                      <span className="sr-only">{t('storytellerLabel')}</span>
                    </div>
                  )}
                  {isReady && (
                    <div title={t('playerReadyForNextRound')}>
                      <FastForward className="text-purple-500 size-[clamp(1rem,1.5vw,1.25rem)]" />
                      <span className="sr-only">{t('playerReadyForNextRound')}</span>
                    </div>
                  )}
                  {hasVoted && (
                    <div title={t('playerVoted')}>
                      <CheckCircle className="text-blue-500 size-[clamp(1rem,1.s5vw,1.25rem)]" />
                      <span className="sr-only">{t('playerVoted')}</span>
                    </div>
                  )}
                  {hasSubmitted && (
                    <div title={t('cardSubmitted')}>
                      <CheckCircle className="text-green-500 size-[clamp(1rem,1.5vw,1.25rem)]" />
                      <span className="sr-only">{t('cardSubmitted')}</span>
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {spectators && spectators.length > 0 && (
        <div className="mt-2 md:mt-0">
          <h3 className="font-headline text-center text-primary mb-2 text-xl">{t('spectators')}</h3>
          <div className="grid grid-cols-2 md:grid-cols-1 gap-2 md:gap-3">
              {spectators.map((spectator) => {
                  const isCurrentUserSpectator = spectator.id === currentUserId;
                  return (
                    <div key={spectator.id} className="p-2 md:p-3 bg-background/50 rounded-lg flex items-center gap-2 md:gap-3 border opacity-75 h-16 md:h-auto">
                        <Avatar className="size-[clamp(2rem,4vw,3rem)] border border-ring">
                          <AvatarImage src={spectator.avatar} />
                          <AvatarFallback className={cn("text-card-foreground", spectator.avatarColor)}>{spectator.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 overflow-hidden flex items-center gap-1.5">
                          <p className="font-bold truncate text-[clamp(0.875rem,1.5vw,1.125rem)]">{spectator.name}</p>
                          {isCurrentUserSpectator && (
                              <button onClick={onEditName} className="text-muted-foreground hover:text-foreground transition-colors shrink-0" title={t('editNameTooltip')}>
                                  <Pencil className="size-[clamp(0.75rem,1.2vw,1rem)]" />
                                  <span className="sr-only">{t('editNameSr')}</span>
                              </button>
                          )}
                        </div>
                    </div>
                  );
              })}
          </div>
        </div>
      )}
    </aside>
  );
}
