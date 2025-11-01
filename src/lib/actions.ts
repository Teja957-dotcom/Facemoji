'use server';

import { promptEmojiMapping } from '@/ai/flows/prompt-emoji-mapping';
import { generateEmojiSound } from '@/ai/flows/generate-emoji-sound';
import type { EmotionEmojiMap, Emotion } from './types';
import { ALL_EMOTIONS } from './types';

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
      };
    }
    
    return validatedResult as EmotionEmojiMap;
  } catch (error) {
    console.error('Error getting emoji suggestions:', error);
    return { error: 'Failed to get AI suggestions. Please try again.' };
  }
}

const soundPrompts: Record<Emotion, string> = {
  happy: 'A cheerful, laughing giggle.',
  sad: 'A soft, sad "aww" sound.',
  angry: 'A deep, angry "grr" sound.',
  surprised: 'A quick gasp of surprise with a sparkling chime.',
  disgusted: 'A sound of disgust, like "Ugh".',
  fearful: 'A sharp gasp of fear with an echoing wind sound.',
  neutral: 'A neutral, soft hum.',
};

export async function getGeneratedSounds(): Promise<{ soundMap: Record<Emotion, string> } | { error: string }> {
  try {
    const soundPromises = ALL_EMOTIONS.map(emotion => 
      generateEmojiSound({ description: soundPrompts[emotion] })
    );

    const results = await Promise.all(soundPromises);

    const soundMap = results.reduce((acc, result, index) => {
      const emotion = ALL_EMOTIONS[index];
      acc[emotion] = result.soundDataUri;
      return acc;
    }, {} as Record<Emotion, string>);
    
    return { soundMap };
  } catch (error) {
    console.error('Error generating sounds:', error);
    return { error: 'Failed to generate AI sounds. Please try again.' };
  }
}
