
export type Emotion = 'neutral' | 'happy' | 'sad' | 'angry' | 'surprised' | 'disgusted' | 'fearful' | 'laughing';

export const ALL_EMOTIONS: Emotion[] = ['neutral', 'happy', 'sad', 'angry', 'surprised', 'disgusted', 'fearful', 'laughing'];

export type EmotionEmojiMap = Record<Emotion, string>;
export type EmotionSoundMap = Record<Emotion, string>;


export const emotionColors: Record<Emotion, string> = {
    neutral: 'hsl(220 20% 97%)',
    happy: 'hsl(50 100% 80%)',
    laughing: 'hsl(50 100% 70%)',
    sad: 'hsl(210 100% 80%)',
    angry: 'hsl(0 100% 80%)',
    surprised: 'hsl(300 100% 80%)',
    disgusted: 'hsl(100 50% 80%)',
    fearful: 'hsl(260 60% 80%)',
};
