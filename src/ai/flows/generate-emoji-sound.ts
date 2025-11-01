'use server';

/**
 * @fileOverview A Genkit flow to generate sound for an emoji using TTS.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import wav from 'wav';

const GenerateEmojiSoundInputSchema = z.object({
  prompt: z.string().describe('The text prompt describing the sound to generate.'),
});
export type GenerateEmojiSoundInput = z.infer<typeof GenerateEmojiSoundInputSchema>;

const GenerateEmojiSoundOutputSchema = z.object({
  media: z.string().describe('The generated sound as a base64 data URI.'),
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

    const bufs: any[] = [];
    writer.on('error', reject);
    writer.on('data', (d) => {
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
  async (input) => {
    const { media } = await ai.generate({
        model: 'googleai/gemini-2.5-flash-preview-tts',
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Algenib' },
            },
          },
        },
        prompt: input.prompt,
      });

    if (!media) {
      throw new Error('No media was returned from the TTS model.');
    }
    
    const audioBuffer = Buffer.from(media.url.substring(media.url.indexOf(',') + 1), 'base64');

    const wavBase64 = await toWav(audioBuffer);

    return {
      media: `data:audio/wav;base64,${wavBase64}`,
    };
  }
);
