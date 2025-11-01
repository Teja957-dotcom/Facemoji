import { Cog } from 'lucide-react';
import { SettingsPanel } from './settings-panel';
import { Button } from './ui/button';

export function Header() {
  return (
    <header className="flex h-16 items-center justify-between border-b bg-card px-4 sm:px-6">
      <h1 className="font-headline text-2xl font-bold text-primary">
        FaceMoji
      </h1>
      <SettingsPanel>
        <Button variant="ghost" size="icon" aria-label="Settings">
          <Cog className="h-6 w-6" />
        </Button>
      </SettingsPanel>
    </header>
  );
}
