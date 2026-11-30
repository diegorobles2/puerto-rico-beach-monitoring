import { UserRound } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';

export function ProfileAvatar({ username, photoUrl }: { username?: string; photoUrl?: string | null }) {
  return <Avatar>
    {photoUrl && <AvatarImage src={photoUrl} alt={username ? `${username}'s profile photo` : 'Profile photo'} />}
    <AvatarFallback>{username ? username.slice(0, 2).toUpperCase() : <UserRound aria-hidden="true" />}</AvatarFallback>
  </Avatar>;
}
