'use client';

import dynamic from 'next/dynamic';
import { Header } from '@/components/header';
import { Card, CardContent } from '@/components/ui/card';
import { LoaderCircle } from 'lucide-react';
import * as React from 'react';
import type { Emotion, EmotionEmojiMap } from '@/lib/types';
import { SettingsPanel } from '@/components/settings-panel';

const EmojiCam = dynamic(() => import('@/components/emoji-cam'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
      <span className="ml-4 text-lg text-muted-foreground">Starting camera...</span>
    </div>
  ),
});

const emotionBackgroundColors: Record<Emotion, string> = {
  happy: 'bg-yellow-200/30',
  sad: 'bg-blue-200/30',
  angry: 'bg-red-200/30',
  surprised: 'bg-purple-200/30',
  disgusted: 'bg-green-200/30',
  fearful: 'bg-gray-400/30',
  neutral: 'bg-gray-200/30',
};

export default function Home() {
  const [dominantEmotion, setDominantEmotion] = React.useState<Emotion | null>(null);
  const [emojiMap, setEmojiMap] = React.useState<EmotionEmojiMap>({
    neutral: '😐',
    happy: '🙂',
    sad: '😢',
    angry: '😡',
    surprised: '😮',
    disgusted: '🤢',
    fearful: '😨',
  });

  const backgroundClass = dominantEmotion ? emotionBackgroundColors[dominantEmotion] : 'bg-background';

  return (
    <div className={`flex min-h-screen w-full flex-col transition-colors duration-500 ${backgroundClass}`}>
      <Header>
        <SettingsPanel emojiMap={emojiMap} setEmojiMap={setEmojiMap} />
      </Header>
      <div className="flex flex-1 items-center justify-center p-4 sm:p-6 md:p-8">
        <Card className="w-full max-w-4xl shadow-2xl">
          <CardContent className="p-2 sm:p-4">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-md bg-secondary">
              <EmojiCam onEmotionChange={setDominantEmotion} emojiMap={emojiMap} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
