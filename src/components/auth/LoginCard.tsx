"use client";

import { Button } from "@/components/ui/button";
import { Card as UICard, CardContent, CardHeader, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/context/language-context";
import { Loader2, PlusCircle, LogIn } from "lucide-react";

interface LoginCardProps {
    playerName: string;
    setPlayerName: (name: string) => void;
    joinCode: string;
    setJoinCode: (code: string) => void;
    handleCreateGame: () => void;
    handleJoinGame: () => void;
    isCreating: boolean;
    isJoining: boolean;
    isActionsDisabled: boolean;
}

export function LoginCard({
    playerName,
    setPlayerName,
    joinCode,
    setJoinCode,
    handleCreateGame,
    handleJoinGame,
    isCreating,
    isJoining,
    isActionsDisabled,
}: LoginCardProps) {
    const { t } = useLanguage();

    return (
        <div className="flex flex-col items-center justify-center text-center h-full animate-fade-in">
            <UICard className="w-full max-w-lg p-8 shadow-2xl bg-card/80 backdrop-blur-sm border-2 border-border">
                <CardHeader>
                    <h1 className="font-headline text-5xl md:text-6xl font-bold text-primary">{t('homeTitle')}</h1>
                    <CardDescription className="text-muted-foreground text-lg mt-2">{t('homeDescription')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="text-left">
                        <Label htmlFor="playerName" className="font-headline text-xl">{t('yourNameLabel')}</Label>
                        <Input
                            id="playerName"
                            value={playerName}
                            onChange={(e) => setPlayerName(e.target.value)}
                            placeholder={t('yourNamePlaceholder')}
                            className="mt-2 text-lg"
                            maxLength={12}
                        />
                         {playerName.length > 0 && playerName.trim().length < 3 ? (
                            <p className="text-[11px] text-destructive mt-2">{t('nameMinLengthError')}</p>
                        ) : (
                            <p className="text-[11px] text-muted-foreground mt-2">{t('nameVisibilityHint')}</p>
                        )}
                    </div>
                    <div className="space-y-4">
                        <Button onClick={handleCreateGame} className="w-full text-lg" disabled={isActionsDisabled}>
                            {isCreating ? (
                                <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                            ) : (
                                <PlusCircle className="mr-2 h-6 w-6" />
                            )}
                            {isCreating ? t('creatingGameButton') : t('createGameButton')}
                        </Button>
                    </div>
                    <div className="flex items-center space-x-2">
                        <hr className="flex-grow border-border" />
                        <span className="text-muted-foreground">{t('or')}</span>
                        <hr className="flex-grow border-border" />
                    </div>
                    <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row gap-2">
                            <Input
                                value={joinCode}
                                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                                placeholder={t('joinCodePlaceholder')}
                                className="text-lg flex-1"
                                maxLength={4}
                            />
                            <Button onClick={handleJoinGame} className="text-lg flex-shrink-0 sm:w-48" disabled={isActionsDisabled || !joinCode}>
                                {isJoining ? <Loader2 className="mr-2 h-6 w-6 animate-spin" /> : <LogIn className="mr-2 h-6 w-6" />} 
                                {isJoining ? t('joiningGameButton') : t('joinGameButton')}
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </UICard>
        </div>
    );
}
