
'use client';
import type { Player, SubmittedCard, Vote } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Crown, CheckCircle, BookOpen } from 'lucide-react';
import { useLanguage } from '@/context/language-context';

export function Scoreboard({ players, spectators, submittedCards, votes, hostId }: { players: Player[]; spectators?: Player[], submittedCards?: SubmittedCard[], votes?: Vote[], hostId: string }) {
  const { t } = useLanguage();

  return (
    <aside className="w-full shrink-0 md:w-64 lg:w-72 xl:w-80 2xl:w-88 fhd:w-96 md:h-full bg-card border-b md:border-r md:border-b-0 p-2 md:p-4 flex flex-col gap-4 overflow-y-auto max-h-[20vh] md:max-h-full">
      <div>
        <h2 className="hidden font-headline text-3xl xl:text-4xl 2xl:text-5xl font-bold text-center text-primary md:block">{t('scoreboardTitle')}</h2>
        
        <div className="grid grid-cols-2 md:grid-cols-1 gap-2 md:gap-3 md:mt-4">
          {players.sort((a,b) => b.score - a.score).map((player) => {
            const hasSubmitted = submittedCards?.some(sc => sc.playerId === player.id);
            const hasVoted = votes?.some(v => v.voterId === player.id);
            return (
              <div key={player.id} className="p-2 md:p-3 bg-background/50 rounded-lg flex items-center gap-2 md:gap-3 border h-16 md:h-auto">
                <Avatar className="h-8 w-8 md:h-9 md:w-9 xl:h-10 xl:w-10 2xl:h-12 2xl:w-12">
                  <AvatarImage src={player.avatar} />
                  <AvatarFallback>{player.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden">
                  <p className="font-bold truncate text-sm md:text-base xl:text-lg 2xl:text-xl">{player.name}</p>
                  <p className="text-xs md:text-sm xl:text-base 2xl:text-lg text-muted-foreground">
                    <span className="hidden md:inline">{t('score')} </span>
                    {player.score}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 ml-auto">
                  {hasSubmitted && (
                    <div title={t('cardSubmitted')}>
                      <CheckCircle className="w-5 h-5 xl:w-6 xl:h-6 2xl:w-7 2xl:h-7 text-green-500" />
                      <span className="sr-only">{t('cardSubmitted')}</span>
                    </div>
                  )}
                  {hasVoted && (
                    <div title={t('playerVoted')}>
                      <CheckCircle className="w-5 h-5 xl:w-6 xl:h-6 2xl:w-7 2xl:h-7 text-blue-500" />
                      <span className="sr-only">{t('playerVoted')}</span>
                    </div>
                  )}
                  {player.isStoryteller && (
                    <div title={t('storytellerLabel')}>
                      <BookOpen className="w-5 h-5 xl:w-6 xl:h-6 2xl:w-7 2xl:h-7 text-primary" />
                      <span className="sr-only">{t('storytellerLabel')}</span>
                    </div>
                  )}
                  {player.id === hostId && (
                    <div title={t('host')}>
                      <Crown className="w-5 h-5 xl:w-6 xl:h-6 2xl:w-7 2xl:h-7 text-yellow-500" />
                      <span className="sr-only">{t('host')}</span>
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
              {spectators.map((spectator) => (
              <div key={spectator.id} className="p-2 md:p-3 bg-background/50 rounded-lg flex items-center gap-2 md:gap-3 border opacity-75 h-16 md:h-auto">
                  <Avatar className="h-8 w-8 md:h-9 md:w-9 xl:h-10 xl:w-10 2xl:h-12 2xl:w-12">
                    <AvatarImage src={spectator.avatar} />
                    <AvatarFallback>{spectator.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 overflow-hidden">
                    <p className="font-bold truncate text-sm md:text-base xl:text-lg 2xl:text-xl">{spectator.name}</p>
                  </div>
              </div>
              ))}
          </div>
        </div>
      )}
    </aside>
  );
}
