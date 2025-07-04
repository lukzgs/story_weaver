'use client';
import type { Player, SubmittedCard, Vote, Game } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Crown, CheckCircle, BookOpen, FastForward, Pencil, Star } from 'lucide-react';
import { useLanguage } from '@/context/language-context';
import { cn } from '@/lib/utils';
import { useMemo } from 'react';

export function Scoreboard({ players, spectators, submittedCards, votes, hostId, readyForNextRound, currentUserId, onEditName, roundPoints, roundState }: { 
    players: Player[]; 
    spectators?: Player[], 
    submittedCards?: SubmittedCard[], 
    votes?: Vote[], 
    hostId: string, 
    readyForNextRound?: string[],
    currentUserId: string,
    onEditName: () => void,
    roundPoints?: { [playerId: string]: number };
    roundState?: Game['roundState'];
}) {
  const { t } = useLanguage();

    const sortedPlayers = useMemo(() => {
        // Create a stable sort based on entry order (or another stable property if available)
        // For now, we assume the players array from Firestore is in a stable order.
        return [...players];
    }, [players]);

  return (
    <aside className="w-full shrink-0 md:w-64 lg:w-72 xl:w-80 2xl:w-88 fhd:w-96 md:h-full bg-card border-b md:border-r md:border-b-0 p-2 md:p-4 flex flex-col gap-4 overflow-y-auto max-h-[20vh] md:max-h-full">
      <div>
        <h2 className="hidden font-headline text-3xl xl:text-4xl 2xl:text-5xl font-bold text-center text-primary md:block">{t('scoreboardTitle')}</h2>
        
        <div className="grid grid-cols-2 md:grid-cols-1 gap-2 md:gap-3 md:mt-4">
          {sortedPlayers.map((player) => {
            const hasSubmitted = submittedCards?.some(sc => sc.playerId === player.id);
            const hasVoted = votes?.some(v => v.voterId === player.id);
            const isReady = readyForNextRound?.includes(player.id);
            const isCurrentUser = player.id === currentUserId;
            const pointsGained = roundPoints?.[player.id] ?? 0;
            const showPointsGained = roundState === 'REVEAL' && pointsGained > 0;

            return (
              <div key={player.id} className="p-2 md:p-3 bg-background/50 rounded-lg flex items-center gap-2 md:gap-3 border h-16 md:h-auto">
                <Avatar className="h-8 w-8 md:h-9 md:w-9 xl:h-10 xl:w-10 2xl:h-12 2xl:w-12 border border-ring">
                  <AvatarImage src={player.avatar} />
                  <AvatarFallback className={cn("text-card-foreground", player.avatarColor)}>{player.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden">
                  <div className="flex items-center gap-1.5">
                    <p className="font-bold truncate text-sm md:text-base xl:text-lg 2xl:text-xl">{player.name}</p>
                    {isCurrentUser && (
                        <button onClick={onEditName} className="text-muted-foreground hover:text-foreground transition-colors shrink-0" title={t('editNameTooltip')}>
                            <Pencil className="w-3 h-3" />
                            <span className="sr-only">{t('editNameSr')}</span>
                        </button>
                    )}
                    {player.id === hostId && (
                        <Crown className="w-4 h-4 text-yellow-500 shrink-0" title={t('host')} />
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-xs md:text-sm xl:text-base 2xl:text-lg text-muted-foreground">
                    <Star className="w-4 h-4" />
                    <span>{player.score}</span>
                     {showPointsGained && (
                      <span className="ml-2 font-bold text-green-500 animate-fade-in">
                          +{pointsGained}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 ml-auto">
                  {player.isStoryteller && (
                    <div title={t('storytellerLabel')}>
                      <BookOpen className="w-4 h-4 text-primary" />
                      <span className="sr-only">{t('storytellerLabel')}</span>
                    </div>
                  )}
                  {isReady && (
                    <div title={t('playerReadyForNextRound')}>
                      <FastForward className="w-4 h-4 text-purple-500" />
                      <span className="sr-only">{t('playerReadyForNextRound')}</span>
                    </div>
                  )}
                  {hasVoted && (
                    <div title={t('playerVoted')}>
                      <CheckCircle className="w-4 h-4 text-blue-500" />
                      <span className="sr-only">{t('playerVoted')}</span>
                    </div>
                  )}
                  {hasSubmitted && (
                    <div title={t('cardSubmitted')}>
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span className="sr-only">{t('cardSubmitted')}</span>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {spectators && spectators.length > 0 && (
        <div className="mt-2 md:mt-0">
          <h3 className="font-headline text-lg md:text-2xl xl:text-3xl 2xl:text-4xl font-bold text-center text-primary mb-2">{t('spectators')}</h3>
          <div className="grid grid-cols-2 md:grid-cols-1 gap-2 md:gap-3">
              {spectators.map((spectator) => {
                  const isCurrentUserSpectator = spectator.id === currentUserId;
                  return (
                    <div key={spectator.id} className="p-2 md:p-3 bg-background/50 rounded-lg flex items-center gap-2 md:gap-3 border opacity-75 h-16 md:h-auto">
                        <Avatar className="h-8 w-8 md:h-9 md:w-9 xl:h-10 xl:w-10 2xl:h-12 2xl:w-12 border border-ring">
                          <AvatarImage src={spectator.avatar} />
                          <AvatarFallback className={cn("text-card-foreground", spectator.avatarColor)}>{spectator.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 overflow-hidden flex items-center gap-1.5">
                          <p className="font-bold truncate text-sm md:text-base xl:text-lg 2xl:text-xl">{spectator.name}</p>
                          {isCurrentUserSpectator && (
                              <button onClick={onEditName} className="text-muted-foreground hover:text-foreground transition-colors shrink-0" title={t('editNameTooltip')}>
                                  <Pencil className="w-3 h-3" />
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
