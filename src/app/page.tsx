'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

const emojis = ['😀', '😂', '😍', '🥳', '😎', '🤩', '🤯', '😱', '😡', '😢'];

type EmojiStyle = {
  '--i': number;
  left: string;
  top: string;
  animationDelay: string;
  animationDuration: string;
  transform: string;
};

export default function LandingPage() {
  const [emojiStyles, setEmojiStyles] = React.useState<EmojiStyle[]>([]);

  React.useEffect(() => {
    // This code runs only on the client, after the component has mounted.
    // This avoids the hydration mismatch error.
    const styles = emojis.map((_, index) => ({
      '--i': index + 1,
      left: `${Math.random() * 90}%`,
      top: `${Math.random() * 90}%`,
      animationDelay: `${Math.random() * -20}s`,
      animationDuration: `${10 + Math.random() * 10}s`,
      transform: `scale(${0.5 + Math.random() * 1.5})`,
    }));
    setEmojiStyles(styles);
  }, []);

  return (
    <div
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-cover bg-center p-4"
      style={{
        backgroundImage:
          "url('https://images.unsplash.com/photo-1620021392901-2244a375445c?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D')",
      }}
      data-ai-hint="emoji world landscape"
    >
      <div className="absolute inset-0 bg-black/30" />
      {emojiStyles.map((style, index) => (
        <div
          key={index}
          className="emoji-float absolute text-4xl sm:text-5xl md:text-6xl"
          style={style as React.CSSProperties}
        >
          {emojis[index]}
        </div>
      ))}

      <div className="relative z-10 flex flex-col items-center text-center rounded-xl bg-white/20 backdrop-blur-sm p-8 shadow-2xl">
        <h1 className="font-headline text-5xl font-extrabold tracking-tighter text-white sm:text-6xl md:text-7xl lg:text-8xl">
          Welcome to Emoji World
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-gray-200 sm:text-xl md:text-2xl">
          Where Your Expressions Come to Life!
        </p>
        <Button size="lg" className="mt-8" asChild>
          <Link href="/facemoji">
            Get Started
            <ArrowRight className="ml-2" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
