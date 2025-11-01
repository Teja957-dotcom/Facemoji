import { Cog } from 'lucide-react';
import Link from 'next/link';

export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex h-16 items-center justify-between border-b bg-card px-4 sm:px-6">
      <Link href="/">
        <h1 className="font-headline text-2xl font-bold text-primary">
          FaceMoji
        </h1>
      </Link>
      {children}
    </header>
  );
}
