'use client';
import type { Card as CardType } from '@/lib/types';
import { DepictaCard } from './depicta-card';
import { useLanguage } from '@/context/language-context';

interface PlayerHandProps {
  cards: CardType[];
  selectedCard: CardType | null;
  onSelectCard: (card: CardType) => void;
}

export function PlayerHand({ cards, selectedCard, onSelectCard }: PlayerHandProps) {
  const { t } = useLanguage();
  return (
    <div className="w-full pb-4">
      <p className="text-center font-headline text-lg mb-2 text-foreground/80">{t('yourHand')}</p>
      <div className="flex justify-center items-end gap-2 h-[22vh] min-h-[180px]">
        {cards.map((card) => (
          <div
            key={card.id}
            className="w-1/6 max-w-[140px] h-full transition-transform duration-300 hover:-translate-y-4"
          >
            <DepictaCard
              card={card}
              isSelected={selectedCard?.id === card.id}
              onSelect={() => onSelectCard(card)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
