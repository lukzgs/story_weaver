
'use client';
import type { Card as CardType } from '@/lib/types';
import { DepictaCard } from './depicta-card';
import { useLanguage } from '@/context/language-context';
import { cn } from '@/lib/utils';

interface PlayerHandProps {
  cards: CardType[];
  selectedCard: CardType | null;
  onSelectCard: (card: CardType) => void;
  onViewCard: (card: CardType) => void;
  disabled?: boolean;
}

export function PlayerHand({ cards, selectedCard, onSelectCard, onViewCard, disabled }: PlayerHandProps) {
  const { t } = useLanguage();
  return (
    <div className="w-full pb-4">
      <p className="text-center font-headline text-lg mb-2 text-foreground/80">{t('yourHand')}</p>
      <div className="flex justify-center items-end gap-2 h-[22vh] min-h-[180px]">
        {cards.map((card) => (
          <div
            key={card.id}
            className={cn(
                "w-1/6 max-w-[140px] h-full transition-transform duration-300 cursor-pointer",
                !disabled && "hover:-translate-y-4"
            )}
            onClick={() => {
              if (disabled) {
                onViewCard(card);
              } else {
                onSelectCard(card);
              }
            }}
          >
            <DepictaCard
              card={card}
              isSelected={selectedCard?.id === card.id}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
