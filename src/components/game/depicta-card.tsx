
'use client';
import { cn } from '@/lib/utils';
import type { Card as CardType } from '@/lib/types';
import { useState, useEffect, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

interface DepictaCardProps extends React.HTMLAttributes<HTMLDivElement> {
  card: CardType;
  isSelected?: boolean;
  isFaceDown?: boolean;
}

export function DepictaCard({ card, isSelected, isFaceDown, className, ...props }: DepictaCardProps) {
  const [isLoading, setIsLoading] = useState(true);

  // Randomize card back design
  const cardBackUrl = useMemo(() => {
    const backNumber = Math.random() < 0.5 ? 1 : 2;
    return `/cards/back_00${backNumber}.avif`;
  }, []);

  useEffect(() => {
    // Reset loading state if the card source changes.
    // This is important if the component is reused for different cards.
    setIsLoading(true);
  }, [card?.imageUrl]);
  
  const cardClasses = cn(
    'relative aspect-[7/10] w-full rounded-xl overflow-hidden shadow-lg transition-all duration-300 ease-in-out bg-muted',
    isSelected && 'ring-4 ring-accent ring-offset-2 ring-offset-background scale-105',
    className
  );

  if (!card) {
    return <div className={cardClasses} {...props}><Skeleton className="w-full h-full" /></div>;
  }

  const handleLoad = () => {
    setIsLoading(false);
  };

  return (
    <div className={cardClasses} {...props}>
      {isFaceDown ? (
        // The back of the card is a static asset, so it doesn't need a complex loading state.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cardBackUrl}
          alt="Card back"
          className="object-cover w-full h-full"
        />
      ) : (
        <>
          {isLoading && <Skeleton className="absolute inset-0 w-full h-full" />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={card.imageUrl}
            alt="" // Set alt to empty string to prevent it from displaying while loading.
            className={cn(
              "object-cover w-full h-full transition-opacity duration-300",
              isLoading ? "opacity-0" : "opacity-100"
            )}
            onLoad={handleLoad}
            onError={handleLoad} // Also hide skeleton on error to avoid it getting stuck.
          />
        </>
      )}
    </div>
  );
}
