'use client';

import dynamic from 'next/dynamic';
import { Header } from '@/components/header';
import { Card, CardContent } from '@/components/ui/card';
import { LoaderCircle } from 'lucide-react';

const EmojiCam = dynamic(() => import('@/components/emoji-cam'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
      <span className="ml-4 text-lg text-muted-foreground">Starting camera...</span>
    </div>
  ),
});

export default function Home() {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <div className="flex flex-1 items-center justify-center p-4 sm:p-6 md:p-8">
        <Card className="w-full max-w-4xl shadow-2xl">
          <CardContent className="p-2 sm:p-4">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-md bg-secondary">
              <EmojiCam />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
