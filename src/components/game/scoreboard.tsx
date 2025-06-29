'use client';
import type { Player } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Crown } from 'lucide-react';
import { useLanguage } from '@/context/language-context';

export function Scoreboard({ players }: { players: Player[] }) {
  const { t } = useLanguage();
  return (
    <aside className="w-64 h-full bg-card border-r p-4 flex flex-col gap-4">
      <h2 className="font-headline text-3xl font-bold text-center text-primary">{t('scoreboardTitle')}</h2>
      <div className="flex flex-col gap-3">
        {players.sort((a,b) => b.score - a.score).map((player) => (
          <div key={player.id} className="p-3 bg-background/50 rounded-lg flex items-center gap-3 border">
            <Avatar>
              <AvatarImage src={player.avatar} />
              <AvatarFallback>{player.name.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 overflow-hidden">
              <p className="font-bold truncate">{player.name}</p>
              <p className="text-sm text-muted-foreground">{t('score')} {player.score}</p>
            </div>
            {player.isStoryteller && (
              <div title={t('storytellerLabel')}>
                <Crown className="w-5 h-5 text-yellow-500" />
                <span className="sr-only">{t('storytellerLabel')}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}
