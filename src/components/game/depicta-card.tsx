'use client';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { Card as CardType } from '@/lib/types';
import { WandSparkles } from 'lucide-react';

interface DepictaCardProps {
  card: CardType;
  isSelected?: boolean;
  onSelect?: () => void;
  isFaceDown?: boolean;
}

export function DepictaCard({ card, isSelected, onSelect, isFaceDown }: DepictaCardProps) {
  const cardClasses = cn(
    'relative aspect-[7/10] w-full rounded-xl overflow-hidden shadow-lg transition-all duration-300 ease-in-out',
    onSelect && 'cursor-pointer hover:shadow-2xl hover:scale-105',
    isSelected && 'ring-4 ring-accent ring-offset-2 ring-offset-background scale-105',
    isFaceDown ? 'bg-primary flex items-center justify-center' : ''
  );

  return (
    <div className={cardClasses} onClick={onSelect}>
      {isFaceDown ? (
        <WandSparkles className="h-16 w-16 text-primary-foreground/50" />
      ) : (
        <Image
          src={card.imageUrl}
          alt={card.description}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 30vw, (max-width: 1200px) 20vw, 15vw"
          data-ai-hint={card.description}
        />
      )}
    </div>
  );
}
