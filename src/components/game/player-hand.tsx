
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
  isDimmed?: boolean;
}

export function PlayerHand({ cards, selectedCard, onSelectCard, onViewCard, disabled, isDimmed }: PlayerHandProps) {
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
      <div className="hidden md:flex justify-center items-end gap-1 md:gap-2 h-auto">
        {cards.map((card) => (
          <div
            key={card.id}
            className={cn(
                "w-1/6 max-w-[120px] md:max-w-[140px] lg:max-w-[150px] xl:max-w-[160px] 2xl:max-w-[180px] fhd:max-w-[200px] qhd:max-w-[220px] transition-transform duration-300 cursor-pointer",
                !disabled && "hover:-translate-y-4",
                isDimmed && "opacity-70"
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
                    className={cn(
                      "cursor-pointer",
                      isDimmed && "opacity-70"
                    )}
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
          <CarouselPrevious className="left-2" />
          <CarouselNext className="right-2" />
        </Carousel>
      </div>
    </div>
  );
}
