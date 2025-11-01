import { Cog } from 'lucide-react';

export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex h-16 items-center justify-between border-b bg-card px-4 sm:px-6">
      <h1 className="font-headline text-2xl font-bold text-primary">
        FaceMoji
      </h1>
      {children}
    </header>
  );
}
