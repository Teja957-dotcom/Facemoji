'use server';

/**
 * @fileOverview A Genkit flow to refine emotion recognition using GenAI.
 *
 * - refineEmotionRecognition - A function that refines emotion recognition for various facial expressions.
 * - RefineEmotionRecognitionInput - The input type for the refineEmotionRecognition function.
 * - RefineEmotionRecognitionOutput - The return type for the refineEmotionRecognition function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const RefineEmotionRecognitionInputSchema = z.object({
  expression: z.string().describe('The facial expression to be refined (e.g., smiling, angry, sad).'),
  originalDescription: z.string().describe('The original description of the facial expression.'),
});
export type RefineEmotionRecognitionInput = z.infer<typeof RefineEmotionRecognitionInputSchema>;

const RefineEmotionRecognitionOutputSchema = z.object({
  refinedDescription: z.string().describe('The refined description of the facial expression for better emoji mapping.'),
});
export type RefineEmotionRecognitionOutput = z.infer<typeof RefineEmotionRecognitionOutputSchema>;

export async function refineEmotionRecognition(input: RefineEmotionRecognitionInput): Promise<RefineEmotionRecognitionOutput> {
  return refineEmotionRecognitionFlow(input);
}

const refineEmotionRecognitionPrompt = ai.definePrompt({
  name: 'refineEmotionRecognitionPrompt',
  input: {schema: RefineEmotionRecognitionInputSchema},
  output: {schema: RefineEmotionRecognitionOutputSchema},
  prompt: `You are an expert in understanding human facial expressions and their nuances.

You are given an expression and its original description. Your task is to refine the description to better capture the essence of the emotion for accurate emoji mapping.

Expression: {{{expression}}}
Original Description: {{{originalDescription}}}

Refined Description:`,
});

const refineEmotionRecognitionFlow = ai.defineFlow(
  {
    name: 'refineEmotionRecognitionFlow',
    inputSchema: RefineEmotionRecognitionInputSchema,
    outputSchema: RefineEmotionRecognitionOutputSchema,
  },
  async input => {
    const {output} = await refineEmotionRecognitionPrompt(input);
    return output!;
  }
);
