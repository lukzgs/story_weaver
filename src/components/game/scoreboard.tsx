'use client';
import type { Player, SubmittedCard } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Crown, CheckCircle } from 'lucide-react';
import { useLanguage } from '@/context/language-context';

export function Scoreboard({ players, spectators, submittedCards }: { players: Player[]; spectators?: Player[], submittedCards?: SubmittedCard[] }) {
  const { t } = useLanguage();

  return (
    <aside className="w-full shrink-0 md:w-64 md:h-full bg-card border-b md:border-r md:border-b-0 p-4 flex flex-col gap-4 overflow-y-auto max-h-[40vh] md:max-h-full">
      <div>
        <h2 className="hidden font-headline text-3xl font-bold text-center text-primary md:block">{t('scoreboardTitle')}</h2>
        
        <div className="flex flex-col gap-3 md:mt-4">
          {players.sort((a,b) => b.score - a.score).map((player) => {
            const hasSubmitted = submittedCards?.some(sc => sc.playerId === player.id);
            return (
              <div key={player.id} className="p-3 bg-background/50 rounded-lg flex items-center gap-3 border">
                <Avatar>
                  <AvatarImage src={player.avatar} />
                  <AvatarFallback>{player.name.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden">
                  <p className="font-bold truncate">{player.name}</p>
                  <p className="text-sm text-muted-foreground">{t('score')} {player.score}</p>
                </div>
                <div className="flex items-center gap-1.5 ml-auto">
                  {hasSubmitted && (
                    <div title={t('cardSubmitted')}>
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span className="sr-only">{t('cardSubmitted')}</span>
                    </div>
                  )}
                  {player.isStoryteller && (
                    <div title={t('storytellerLabel')}>
                      <Crown className="w-5 h-5 text-yellow-500" />
                      <span className="sr-only">{t('storytellerLabel')}</span>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {spectators && spectators.length > 0 && (
        <div>
            <h3 className="hidden font-headline text-2xl font-bold text-center text-primary md:block">{t('spectators')}</h3>
            <div className="flex flex-col gap-3 md:mt-4">
                {spectators.map((spectator) => (
                <div key={spectator.id} className="p-3 bg-background/50 rounded-lg flex items-center gap-3 border opacity-75">
                    <Avatar>
                    <AvatarImage src={spectator.avatar} />
                    <AvatarFallback>{spectator.name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 overflow-hidden">
                    <p className="font-bold truncate">{spectator.name}</p>
                    </div>
                </div>
                ))}
            </div>
        </div>
      )}
    </aside>
  );
}
