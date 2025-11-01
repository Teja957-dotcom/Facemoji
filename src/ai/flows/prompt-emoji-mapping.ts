'use server';

/**
 * @fileOverview An AI agent that suggests an initial emoji to expression mapping.
 *
 * - promptEmojiMapping - A function that handles the emoji mapping process.
 * - PromptEmojiMappingInput - The input type for the promptEmojiMapping function.
 * - PromptEmojiMappingOutput - The return type for the promptEmojiMapping function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PromptEmojiMappingInputSchema = z.object({
  emotions: z
    .string()
    .describe('A comma separated list of facial emotions to map to emojis.'),
});
export type PromptEmojiMappingInput = z.infer<typeof PromptEmojiMappingInputSchema>;

const PromptEmojiMappingOutputSchema = z.record(z.string(), z.string()).describe('A map of emotions to emojis.');
export type PromptEmojiMappingOutput = z.infer<typeof PromptEmojiMappingOutputSchema>;

export async function promptEmojiMapping(input: PromptEmojiMappingInput): Promise<PromptEmojiMappingOutput> {
  return promptEmojiMappingFlow(input);
}

const prompt = ai.definePrompt({
  name: 'promptEmojiMappingPrompt',
  input: {schema: PromptEmojiMappingInputSchema},
  output: {schema: PromptEmojiMappingOutputSchema},
  prompt: `You are an expert in understanding facial emotions and mapping them to emojis.

Given the following list of emotions: {{{emotions}}}

Please provide a JSON object that maps each emotion to a corresponding emoji.

Ensure that the JSON object is valid and that each emotion is mapped to a single emoji.
`,
});

const promptEmojiMappingFlow = ai.defineFlow(
  {
    name: 'promptEmojiMappingFlow',
    inputSchema: PromptEmojiMappingInputSchema,
    outputSchema: PromptEmojiMappingOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
