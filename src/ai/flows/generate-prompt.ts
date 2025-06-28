'use server';

/**
 * @fileOverview Generates creative prompts for the storyteller in the Depicta game.
 *
 * - generatePrompt - A function that generates a prompt based on the card image and a general theme.
 * - GeneratePromptInput - The input type for the generatePrompt function.
 * - GeneratePromptOutput - The return type for the generatePrompt function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GeneratePromptInputSchema = z.object({
  theme: z.string().describe('The theme of the game round.'),
  cardDescription: z.string().describe('A description of the selected card image.'),
});
export type GeneratePromptInput = z.infer<typeof GeneratePromptInputSchema>;

const GeneratePromptOutputSchema = z.object({
  prompt: z.string().describe('An imaginative prompt for the storyteller.'),
});
export type GeneratePromptOutput = z.infer<typeof GeneratePromptOutputSchema>;

export async function generatePrompt(input: GeneratePromptInput): Promise<GeneratePromptOutput> {
  return generatePromptFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generatePromptPrompt',
  input: {schema: GeneratePromptInputSchema},
  output: {schema: GeneratePromptOutputSchema},
  prompt: `You are a creative prompt generator for the game Depicta, similar to Dixit.

  The storyteller needs a creative prompt to inspire other players based on a card they selected.

  Generate a prompt based on the following card description and theme:

  Theme: {{{theme}}}
  Card Description: {{{cardDescription}}}

  Prompt:`,
});

const generatePromptFlow = ai.defineFlow(
  {
    name: 'generatePromptFlow',
    inputSchema: GeneratePromptInputSchema,
    outputSchema: GeneratePromptOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
