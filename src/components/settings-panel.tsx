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
import { WandSparkles, LoaderCircle, Cog } from 'lucide-react';

export function SettingsPanel({
  emojiMap,
  setEmojiMap,
}: {
  emojiMap: EmotionEmojiMap;
  setEmojiMap: (newMap: EmotionEmojiMap) => void;
}) {
  const [localEmojiMap, setLocalEmojiMap] = React.useState(emojiMap);
  const [isFetching, setIsFetching] = React.useState(false);
  const { toast } = useToast();

  React.useEffect(() => {
    setLocalEmojiMap(emojiMap);
  }, [emojiMap]);

  const handleInputChange = (emotion: Emotion, value: string) => {
    setLocalEmojiMap((prev) => ({ ...prev, [emotion]: value }));
  };

  const handleSaveChanges = () => {
    setEmojiMap(localEmojiMap);
    toast({
      title: 'Settings Saved',
      description: 'Your emoji mappings have been updated.',
    });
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
      setLocalEmojiMap(result);
      toast({
        title: 'AI Suggestions Applied',
        description: 'The emoji mappings have been updated with AI suggestions.',
      });
    }
  };

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Settings">
          <Cog className="h-6 w-6" />
        </Button>
      </SheetTrigger>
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
                value={localEmojiMap[emotion]}
                onChange={(e) => handleInputChange(emotion, e.target.value)}
                className="col-span-2"
                maxLength={2}
              />
            </div>
          ))}
        </div>
        <SheetFooter className="mt-auto flex-col-reverse gap-2 pt-4 sm:flex-row">
          <Button
            onClick={handleGetSuggestions}
            disabled={isFetching}
            className="w-full bg-accent text-accent-foreground hover:bg-accent/90 sm:w-auto"
          >
            {isFetching ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <WandSparkles />
            )}
            <span>AI Suggestions</span>
          </Button>
          <SheetClose asChild>
            <Button
              type="submit"
              className="w-full sm:w-auto"
              onClick={handleSaveChanges}
            >
              Save Changes
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
