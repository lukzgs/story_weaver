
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
      <p className="text-center font-headline mb-2 text-foreground/80 text-[clamp(1.125rem,2vw,1.25rem)]">{t('yourHand')}</p>
      
      {/* Desktop & Tablet View */}
      <div className="hidden md:flex justify-center items-end gap-[1vw] h-auto">
        {cards.map((card) => (
          <div
            key={card.id}
            className={cn(
                "w-[clamp(80px,12vw,160px)] transition-transform duration-300 cursor-pointer", // Max width reduced for better tablet view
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
        <Carousel className="w-full max-w-xs" opts={{ loop: true }}>
          <CarouselContent className="-ml-1">
            {cards.map((card) => (
              <CarouselItem key={card.id} className="pl-1 basis-1/2 sm:basis-1/3">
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
