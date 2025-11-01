export type Emotion = 'neutral' | 'happy' | 'sad' | 'angry' | 'surprised' | 'disgusted' | 'fearful';

export const ALL_EMOTIONS: Emotion[] = ['neutral', 'happy', 'sad', 'angry', 'surprised', 'disgusted', 'fearful'];

export type EmotionEmojiMap = Record<Emotion, string>;
