'use client';
import { useState, useEffect } from 'react';
import { generatePrompt } from '@/ai/flows/generate-prompt';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast"
import { Wand2 } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { useLanguage } from '@/context/language-context';

interface PromptDisplayProps {
  isStoryteller: boolean;
  cardDescription: string;
}

export function PromptDisplay({ isStoryteller, cardDescription }: PromptDisplayProps) {
  const { t } = useLanguage();
  const [prompt, setPrompt] = useState(t('storytellerChoosingPrompt'));
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Reset prompt if not storyteller or when language changes
    setPrompt(t('storytellerChoosingPrompt'));
  }, [isStoryteller, t]);

  const handleGeneratePrompt = async () => {
    setIsLoading(true);
    try {
      const result = await generatePrompt({
        theme: 'Dreams and Fantasies', // Mock theme
        cardDescription,
      });
      setPrompt(result.prompt);
    } catch (error) {
      console.error('Failed to generate prompt:', error);
      toast({
        variant: "destructive",
        title: t('promptErrorTitle'),
        description: t('promptErrorDescription'),
      });
      setPrompt(t('promptGenerationFailed'));
    }
    setIsLoading(false);
  };

  return (
    <div className="p-4 rounded-lg bg-card/80 shadow-lg text-center backdrop-blur-sm min-h-[120px] flex flex-col justify-center items-center">
      {isLoading ? (
        <div className="space-y-2 w-full">
            <Skeleton className="h-6 w-3/4 mx-auto" />
            <Skeleton className="h-6 w-1/2 mx-auto" />
        </div>
      ) : (
        <p className="font-headline text-2xl mb-4 text-foreground">{prompt}</p>
      )}

      {isStoryteller && (
        <Button onClick={handleGeneratePrompt} disabled={isLoading} size="sm" className="mt-2">
          <Wand2 className="mr-2 h-4 w-4" />
          {isLoading ? t('generatingPrompt') : t('generateAIPrompt')}
        </Button>
      )}
    </div>
  );
}
