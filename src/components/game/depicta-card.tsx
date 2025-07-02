
'use client';
import { cn } from '@/lib/utils';
import type { Card as CardType } from '@/lib/types';
import { WandSparkles } from 'lucide-react';

interface DepictaCardProps {
  card: CardType;
  isSelected?: boolean;
  isFaceDown?: boolean;
}

export function DepictaCard({ card, isSelected, isFaceDown }: DepictaCardProps) {
  const cardClasses = cn(
    'relative aspect-[7/10] w-full rounded-xl overflow-hidden shadow-lg transition-all duration-300 ease-in-out',
    isSelected && 'ring-4 ring-accent ring-offset-2 ring-offset-background scale-105',
    isFaceDown ? 'bg-primary flex items-center justify-center' : ''
  );

  if (!card) {
    return <div className={cardClasses}></div>;
  }

  return (
    <div className={cardClasses}>
      {isFaceDown ? (
        <WandSparkles className="h-16 w-16 text-primary-foreground/50" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={card.imageUrl}
          alt={`Card ${card.id}`}
          className="object-cover w-full h-full"
        />
      )}
    </div>
  );
}
