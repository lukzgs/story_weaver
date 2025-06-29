'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { ThemeToggle } from '@/components/theme-toggle';
import { LanguageToggle } from '@/components/language-toggle';

// Component for whimsical floating shapes
const FloatingShape = ({ className, animationDelay }: { className: string; animationDelay?: string }) => (
  <div
    className={`absolute rounded-full bg-accent/20 blur-2xl -z-10 animate-blob ${className}`}
    style={{ animationDelay }}
  />
);

export default function Home() {
  const [playerName, setPlayerName] = useState('');

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background p-4 font-body">
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <LanguageToggle />
        <ThemeToggle />
      </div>

      <FloatingShape className="w-64 h-64 top-10 left-10" />
      <FloatingShape className="w-72 h-72 top-1/2 right-10" animationDelay="2s" />
      <FloatingShape className="w-56 h-56 bottom-10 left-1/4" animationDelay="4s" />

      <Card className="w-full max-w-md shadow-2xl backdrop-blur-sm bg-card/80 border-2 border-primary/20">
        <CardHeader className="text-center">
          <h1 className="font-headline text-6xl font-bold" style={{ color: 'hsl(var(--primary))' }}>Depicta</h1>
          <CardDescription className="font-body text-lg pt-2">A game of imaginative storytelling</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="font-body">Enter your name</Label>
              <Input 
                id="name" 
                placeholder="Storyteller" 
                className="font-body text-base"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                aria-label="Player Name"
              />
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button asChild className="w-full font-headline text-lg" disabled={!playerName.trim()}>
            <Link href="/game">Join Game</Link>
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
