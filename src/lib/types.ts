
export type Emotion = 'neutral' | 'happy' | 'sad' | 'angry' | 'surprised' | 'disgusted' | 'fearful';

export const ALL_EMOTIONS: Emotion[] = ['neutral', 'happy', 'sad', 'angry', 'surprised', 'disgusted', 'fearful'];

export type EmotionEmojiMap = Record<Emotion, string>;

export const emotionColors: Record<Emotion, string> = {
    neutral: 'hsl(220 20% 97%)',
    happy: 'hsl(50 100% 80%)',
    sad: 'hsl(210 100% 80%)',
    angry: 'hsl(0 100% 80%)',
    surprised: 'hsl(300 100% 80%)',
    disgusted: 'hsl(100 50% 80%)',
    fearful: 'hsl(260 60% 80%)',
};

export const soundMap: Record<Emotion, string> = {
    neutral: '/sounds/neutral.mp3',
    happy: '/sounds/happy.mp3',
    sad: '/sounds/sad.mp3',
    angry: '/sounds/angry.mp3',
    surprised: '/sounds/surprised.mp3',
    disgusted: '/sounds/disgusted.mp3',
    fearful: '/sounds/fearful.mp3',
};
