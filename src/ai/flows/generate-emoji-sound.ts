'use server';

/**
 * @fileOverview A Genkit flow to generate sound for an emoji using GenAI.
 *
 * - generateEmojiSound - A function that generates an audio clip for a given emotion.
 * - GenerateEmojiSoundInput - The input type for the generateEmojiSound function.
 * - GenerateEmojiSoundOutput - The return type for the generateEmojiSound function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import wav from 'wav';
import { googleAI } from '@genkit-ai/google-genai';

const GenerateEmojiSoundInputSchema = z.object({
  description: z.string().describe('A short description of the sound to generate for an emotion.'),
});
export type GenerateEmojiSoundInput = z.infer<typeof GenerateEmojiSoundInputSchema>;

const GenerateEmojiSoundOutputSchema = z.object({
  soundDataUri: z.string().describe('The generated sound as a data URI.'),
});
export type GenerateEmojiSoundOutput = z.infer<typeof GenerateEmojiSoundOutputSchema>;

export async function generateEmojiSound(input: GenerateEmojiSoundInput): Promise<GenerateEmojiSoundOutput> {
  return generateEmojiSoundFlow(input);
}

async function toWav(pcmData: Buffer, channels = 1, rate = 24000, sampleWidth = 2): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    const bufs: Buffer[] = [];
    writer.on('error', reject);
    writer.on('data', (d: Buffer) => {
      bufs.push(d);
    });
    writer.on('end', () => {
      resolve(Buffer.concat(bufs).toString('base64'));
    });

    writer.write(pcmData);
    writer.end();
  });
}

const generateEmojiSoundFlow = ai.defineFlow(
  {
    name: 'generateEmojiSoundFlow',
    inputSchema: GenerateEmojiSoundInputSchema,
    outputSchema: GenerateEmojiSoundOutputSchema,
  },
  async ({ description }) => {
    const { media } = await ai.generate({
      model: googleAI.model('gemini-2.5-flash-preview-tts'),
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Algenib' },
          },
        },
      },
      prompt: description,
    });

    if (!media) {
      throw new Error('No media returned from TTS model.');
    }

    const audioBuffer = Buffer.from(media.url.substring(media.url.indexOf(',') + 1), 'base64');
    const wavBase64 = await toWav(audioBuffer);

    return {
      soundDataUri: `data:audio/wav;base64,${wavBase64}`,
    };
  }
);
