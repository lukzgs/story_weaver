'use client';
import type { Card as CardType } from '@/lib/types';
import { DepictaCard } from './depicta-card';
import { useLanguage } from '@/context/language-context';
import { cn } from '@/lib/utils';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';

interface PlayerHandProps {
  cards: CardType[];
  selectedCard: CardType | null;
  onSelectCard: (card: CardType) => void;
  onViewCard: (card: CardType) => void;
  disabled?: boolean;
}

export function PlayerHand({ cards, selectedCard, onSelectCard, onViewCard, disabled }: PlayerHandProps) {
  const { t } = useLanguage();
  
  const handleCardClick = (card: CardType) => {
    if (disabled) {
      onViewCard(card);
    } else {
      onSelectCard(card);
    }
  };

  return (
    <div className="w-full pb-4">
      <p className="text-center font-headline text-lg mb-2 text-foreground/80">{t('yourHand')}</p>
      
      {/* Desktop View */}
      <div className="hidden md:flex justify-center items-end gap-2 h-[22vh] min-h-[180px]">
        {cards.map((card) => (
          <div
            key={card.id}
            className={cn(
                "w-1/6 max-w-[140px] transition-transform duration-300 cursor-pointer",
                !disabled && "hover:-translate-y-4"
            )}
            onClick={() => handleCardClick(card)}
          >
            <DepictaCard
              card={card}
              isSelected={selectedCard?.id === card.id}
            />
          </div>
        ))}
      </div>

      {/* Mobile Carousel View */}
      <div className="md:hidden flex justify-center">
        <Carousel className="w-full max-w-sm" opts={{ loop: true }}>
          <CarouselContent className="-ml-1">
            {cards.map((card) => (
              <CarouselItem key={card.id} className="pl-1 basis-1/2">
                <div className="p-1">
                  <div
                    onClick={() => handleCardClick(card)}
                    className="cursor-pointer"
                  >
                    <DepictaCard
                      card={card}
                      isSelected={selectedCard?.id === card.id}
                    />
                  </div>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden sm:flex" />
          <CarouselNext className="hidden sm:flex" />
        </Carousel>
      </div>
    </div>
  );
}
