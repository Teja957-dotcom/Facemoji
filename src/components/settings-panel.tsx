'use client';

import * as React from 'react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
  SheetClose,
} from '@/components/ui/sheet';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { useToast } from '@/hooks/use-toast';
import { getEmojiSuggestions } from '@/lib/actions';
import type { Emotion, EmotionEmojiMap } from '@/lib/types';
import { ALL_EMOTIONS } from '@/lib/types';
import { WandSparkles, LoaderCircle } from 'lucide-react';

export function SettingsPanel({ children }: { children: React.ReactNode }) {
  const [emojiMap, setEmojiMap] = React.useState<EmotionEmojiMap>({
    neutral: '😐',
    happy: '🙂',
    sad: '😢',
    angry: '😡',
    surprised: '😮',
    disgusted: '🤢',
    fearful: '😨',
  });
  const [isFetching, setIsFetching] = React.useState(false);
  const { toast } = useToast();

  const handleInputChange = (emotion: Emotion, value: string) => {
    setEmojiMap((prev) => ({ ...prev, [emotion]: value }));
  };

  const handleGetSuggestions = async () => {
    setIsFetching(true);
    const result = await getEmojiSuggestions();
    setIsFetching(false);

    if ('error' in result) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: result.error,
      });
    } else {
      setEmojiMap(result);
      toast({
        title: 'AI Suggestions Applied',
        description: 'The emoji mappings have been updated with AI suggestions.',
      });
    }
  };

  return (
    <Sheet>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent className="flex flex-col">
        <SheetHeader>
          <SheetTitle>Settings</SheetTitle>
          <SheetDescription>
            Customize the emoji for each detected facial expression.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-4 overflow-y-auto p-1">
          {ALL_EMOTIONS.map((emotion) => (
            <div key={emotion} className="grid grid-cols-3 items-center gap-4">
              <Label htmlFor={emotion} className="text-right capitalize">
                {emotion}
              </Label>
              <Input
                id={emotion}
                value={emojiMap[emotion]}
                onChange={(e) => handleInputChange(emotion, e.target.value)}
                className="col-span-2"
                maxLength={2}
              />
            </div>
          ))}
        </div>
        <SheetFooter className="mt-auto flex-col-reverse sm:flex-row gap-2 pt-4">
          <Button
            onClick={handleGetSuggestions}
            disabled={isFetching}
            className="w-full sm:w-auto bg-accent hover:bg-accent/90 text-accent-foreground"
          >
            {isFetching ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <WandSparkles />
            )}
            <span>AI Suggestions</span>
          </Button>
          <SheetClose asChild>
            <Button type="submit" className="w-full sm:w-auto">
              Save Changes
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
