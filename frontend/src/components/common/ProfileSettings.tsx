import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { useProfile } from '../../hooks/useProfile';
import { saveProfile, validateProfilePhoto } from '../../services/profileApi';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSet } from '../ui/field';
import { Input } from '../ui/input';
import { Skeleton } from '../ui/skeleton';
import { ProfileAvatar } from './ProfileAvatar';

export function ProfileSettings({ userId, state }: { userId: string; state: ReturnType<typeof useProfile> }) {
  const [username, setUsername] = useState(state.profile?.username ?? '');
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<string>();
  const [removePhoto, setRemovePhoto] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => { setUsername(state.profile?.username ?? ''); }, [state.profile?.username]);
  useEffect(() => {
    if (!file) { setPreview(undefined); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function submit(event: FormEvent) {
    event.preventDefault(); setPending(true); setError(''); setMessage('');
    try {
      const profile = await saveProfile(userId, { username, photo: file, removePhoto });
      state.onSaved(profile); setUsername(profile.username); setFile(undefined); setRemovePhoto(false);
      if (fileInput.current) fileInput.current.value = '';
      setMessage('Profile saved.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Your profile could not be saved. Please try again.');
    } finally { setPending(false); }
  }

  if (state.loading) return <section className="profile-settings"><p role="status">Loading your profile...</p><Skeleton aria-hidden="true" className="mt-3 h-24 w-full" /></section>;
  if (state.error) return <section className="profile-settings"><Alert variant="destructive"><AlertDescription>{state.error}</AlertDescription></Alert><Button type="button" variant="outline" onClick={state.reload}>Try loading profile again</Button></section>;
  return <section className="profile-settings" aria-labelledby="profile-settings-heading">
    <h2 id="profile-settings-heading">Profile</h2>
    <form onSubmit={event => void submit(event)} aria-busy={pending}>
      <FieldSet disabled={pending}>
        <div className="profile-preview">
          <ProfileAvatar username={state.profile?.username} photoUrl={preview ?? (removePhoto ? null : state.photoUrl)} />
          <div><p>{state.profile ? `@${state.profile.username}` : 'Make it yours'}</p><p>Your username and photo are visible to other users.</p></div>
        </div>
        <FieldGroup className="gap-5">
          <Field>
            <FieldLabel htmlFor="profile-username">Username</FieldLabel>
            <Input id="profile-username" autoComplete="username" required minLength={3} maxLength={25} pattern="@?[A-Za-z0-9_]{3,24}" placeholder="diego" value={username} onChange={event => { setUsername(event.target.value); setError(''); setMessage(''); }} aria-describedby="profile-username-hint" />
            <FieldDescription id="profile-username-hint">Your unique handle. Use 3–24 letters, numbers, or underscores. Saved in lowercase.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="profile-photo">Profile photo</FieldLabel>
            <Input ref={fileInput} id="profile-photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="profile-photo-hint" onChange={event => {
              const photo = event.target.files?.[0];
              if (!photo) return;
              try { validateProfilePhoto(photo); setFile(photo); setRemovePhoto(false); setError(''); setMessage(''); }
              catch (failure) { setError((failure as Error).message); event.target.value = ''; }
            }} />
            <FieldDescription id="profile-photo-hint">JPEG, PNG, or WebP. Maximum 2 MB.</FieldDescription>
          </Field>
        </FieldGroup>
        {(file || (state.profile?.avatar_path && !removePhoto)) && <Button variant="link" type="button" onClick={() => {
          setFile(undefined); setRemovePhoto(true); setMessage(''); if (fileInput.current) fileInput.current.value = '';
        }}>Remove photo</Button>}
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        {state.photoError && !file && <Alert role="status" variant="warning"><AlertDescription>{state.photoError}</AlertDescription></Alert>}
        <p role="status">{pending ? 'Saving profile...' : message}</p>
        <Button type="submit">{pending ? 'Saving...' : 'Save profile'}</Button>
      </FieldSet>
    </form>
  </section>;
}
