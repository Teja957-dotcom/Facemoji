
'use client';

import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

const emojis = ['😀', '😂', '😍', '🥳', '😎', '🤩', '🤯', '😱', '😡', '😢'];

export default function LandingPage() {
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-background p-4">
      {emojis.map((emoji, index) => (
        <div
          key={index}
          className="emoji-float absolute text-4xl sm:text-5xl md:text-6xl"
          style={
            {
              '--i': index + 1,
              left: `${Math.random() * 90}%`,
              top: `${Math.random() * 90}%`,
              animationDelay: `${Math.random() * -20}s`,
              animationDuration: `${10 + Math.random() * 10}s`,
              transform: `scale(${0.5 + Math.random() * 1.5})`,
            } as React.CSSProperties
          }
        >
          {emoji}
        </div>
      ))}

      <div className="relative z-10 flex flex-col items-center text-center">
        <h1 className="font-headline text-5xl font-extrabold tracking-tighter text-primary sm:text-6xl md:text-7xl lg:text-8xl">
          Welcome to Mojis
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground sm:text-xl md:text-2xl">
          Create amazing emojis from your facial expressions. A new way to express yourself, powered by AI.
        </p>
        <Button size="lg" className="mt-8">
          Get Started
          <ArrowRight className="ml-2" />
        </Button>
      </div>
    </div>
  );
}
