import { Settings } from 'lucide-react';
import { ProfileAvatar } from './ProfileAvatar';
import { Button } from '../ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '../ui/dropdown-menu';

export function AccountMenu({ active, username, photoUrl }: { active: boolean; username?: string; photoUrl?: string | null }) {
  return <DropdownMenu modal={false}>
    <DropdownMenuTrigger asChild>
      <Button type="button" variant="ghost" className="profile-button" aria-label="Open account menu" data-active={active}>
        <span aria-hidden="true"><ProfileAvatar username={username} photoUrl={photoUrl} /></span>
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" sideOffset={8} aria-label="My account" className="profile-menu">
      <DropdownMenuLabel>{username ? `@${username}` : 'Your account'}</DropdownMenuLabel>
      <DropdownMenuGroup>
        <DropdownMenuItem asChild>
          <a href="#account" aria-current={active ? 'page' : undefined}><Settings aria-hidden="true" /> Account settings</a>
        </DropdownMenuItem>
      </DropdownMenuGroup>
    </DropdownMenuContent>
  </DropdownMenu>;
}
