
'use client';

import { useState, useEffect } from 'react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface RoundTimerProps {
  endTime: string;
  onTimeUp: () => void;
}

export function RoundTimer({ endTime, onTimeUp }: RoundTimerProps) {
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);

  useEffect(() => {
    const end = new Date(endTime).getTime();
    const start = end - totalDuration * 1000;
    
    // Calculate initial duration only once when endTime changes
    if (endTime) {
        const now = Date.now();
        const duration = Math.round((end - now) / 1000);
        setTotalDuration(duration);
        setTimeLeft(duration);
    }
    
    const interval = setInterval(() => {
      const now = Date.now();
      const remaining = Math.round((end - now) / 1000);
      
      if (remaining <= 0) {
        setTimeLeft(0);
        clearInterval(interval);
        onTimeUp();
      } else {
        setTimeLeft(remaining);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [endTime, onTimeUp]);

  const progress = totalDuration > 0 ? (timeLeft / totalDuration) * 100 : 0;
  
  const timerColorClass = timeLeft <= 10 ? 'text-destructive' : 'text-primary';

  if (timeLeft <= 0) return null;

  return (
    <div className="w-full max-w-xs mx-auto flex items-center gap-2 mb-2">
      <span className={cn("text-lg font-bold", timerColorClass)}>{timeLeft}s</span>
      <Progress value={progress} className="h-2 flex-1" />
    </div>
  );
}
