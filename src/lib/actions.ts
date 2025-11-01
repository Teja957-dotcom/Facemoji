
'use server';

import { promptEmojiMapping } from '@/ai/flows/prompt-emoji-mapping';
import type { EmotionEmojiMap, Emotion, EmotionSoundMap } from './types';
import { ALL_EMOTIONS } from './types';
import { generateEmojiSound } from '@/ai/flows/generate-emoji-sound';

export async function getEmojiSuggestions(): Promise<EmotionEmojiMap | { error: string }> {
  try {
    const result = await promptEmojiMapping({ emotions: ALL_EMOTIONS.join(', ') });
    
    // Validate the result from the AI
    const validatedResult: Partial<EmotionEmojiMap> = {};
    for (const emotion of ALL_EMOTIONS) {
      if (result[emotion] && typeof result[emotion] === 'string') {
        validatedResult[emotion as Emotion] = result[emotion];
      }
    }
    
    if (Object.keys(validatedResult).length !== ALL_EMOTIONS.length) {
      // AI didn't return all expected emotions, return a default map
      console.warn("AI did not return all expected emotions. Using default map.");
      return {
        'neutral': '😐',
        'happy': '🙂',
        'sad': '😢',
        'angry': '😡',
        'surprised': '😮',
        'disgusted': '🤢',
        'fearful': '😨',
        'laughing': '😂',
      };
    }
    
    return validatedResult as EmotionEmojiMap;
  } catch (error) {
    console.error('Error getting emoji suggestions:', error);
    return { error: 'Failed to get AI suggestions. Please try again.' };
  }
}

const soundPrompts: Record<Emotion, string> = {
  happy: 'a short, joyful human laugh',
  laughing: 'a clear human laughter or playful chuckle',
  sad: 'a soft human sob or a sad "aww" sound',
  angry: 'a human grunt of anger or a frustrated "grr" sound',
  surprised: 'a human gasp of surprise, like "oh!" or "wow!"',
  fearful: 'a sharp human gasp of fear',
  disgusted: 'a human sound of disgust, like "ew" or "blegh"',
  neutral: 'a soft, neutral human hum',
};


export async function getEmojiSoundSuggestions(): Promise<EmotionSoundMap | { error: string }> {
  try {
    const soundMap: Partial<EmotionSoundMap> = {};
    const promises = ALL_EMOTIONS.map(async (emotion) => {
      if (soundPrompts[emotion]) {
        const result = await generateEmojiSound({
          prompt: soundPrompts[emotion],
        });
        if (result.media) {
          soundMap[emotion] = result.media;
        }
      }
    });

    await Promise.all(promises);

    if (Object.keys(soundMap).length === 0) {
      return { error: 'Failed to generate any sounds.' };
    }

    return soundMap as EmotionSoundMap;
  } catch (error) {
    console.error('Error getting sound suggestions:', error);
    return { error: 'Failed to get AI sound suggestions. Please try again.' };
  }
}
