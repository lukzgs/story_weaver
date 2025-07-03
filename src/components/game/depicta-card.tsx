
'use client';
import { cn } from '@/lib/utils';
import type { Card as CardType } from '@/lib/types';

interface DepictaCardProps extends React.HTMLAttributes<HTMLDivElement> {
  card: CardType;
  isSelected?: boolean;
  isFaceDown?: boolean;
}

export function DepictaCard({ card, isSelected, isFaceDown, className, ...props }: DepictaCardProps) {
  const cardClasses = cn(
    'relative aspect-[7/10] w-full rounded-xl overflow-hidden shadow-lg transition-all duration-300 ease-in-out',
    isSelected && 'ring-4 ring-accent ring-offset-2 ring-offset-background scale-105',
    className
  );

  if (!card) {
    return <div className={cardClasses} {...props}></div>;
  }

  return (
    <div className={cardClasses} {...props}>
      {isFaceDown ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/cards/back_design.avif"
          alt="Card back"
          className="object-cover w-full h-full"
        />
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
