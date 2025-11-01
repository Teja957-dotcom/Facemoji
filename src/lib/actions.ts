
'use server';

import { promptEmojiMapping } from '@/ai/flows/prompt-emoji-mapping';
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
        'laughing': '😂',
      };
    }
    
    return validatedResult as EmotionEmojiMap;
  } catch (error) {
    console.error('Error getting emoji suggestions:', error);
    return { error: 'Failed to get AI suggestions. Please try again.' };
  }
}
