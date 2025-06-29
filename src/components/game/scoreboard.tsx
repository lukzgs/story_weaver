
'use client';
import type { Player, SubmittedCard } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Crown, CheckCircle, Copy } from 'lucide-react';
import { useLanguage } from '@/context/language-context';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

export function Scoreboard({ players, spectators, submittedCards, gameCode }: { players: Player[]; spectators?: Player[], submittedCards?: SubmittedCard[], gameCode?: string }) {
  const { t } = useLanguage();
  const { toast } = useToast();

  const copyGameCode = () => {
    if (!gameCode) return;
    navigator.clipboard.writeText(gameCode.toUpperCase());
    toast({
        description: t('gameCodeCopied'),
    })
  }

  return (
    <aside className="w-64 h-full bg-card border-r p-4 flex flex-col gap-4 overflow-y-auto">
      <div>
        <h2 className="font-headline text-3xl font-bold text-center text-primary">{t('scoreboardTitle')}</h2>
        
        {gameCode && (
          <div className="mt-4 flex items-center justify-center gap-2 rounded-lg border bg-muted p-2">
              <p className="text-xs font-medium text-muted-foreground">{t('gameCodeLabel')}</p>
              <p className="text-lg font-bold tracking-widest text-foreground">{gameCode.toUpperCase()}</p>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={copyGameCode}>
                  <Copy className="h-4 w-4" />
              </Button>
          </div>
        )}

        <div className="flex flex-col gap-3 mt-4">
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
        <div className="mt-4">
            <h3 className="font-headline text-2xl font-bold text-center text-primary">{t('spectators')}</h3>
            <div className="flex flex-col gap-3 mt-4">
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
