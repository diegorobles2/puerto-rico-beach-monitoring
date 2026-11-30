import { useCallback, useEffect, useState } from 'react';
import { getProfile, getProfilePhotoUrl, type UserProfile } from '../services/profileApi';

export function useProfile(userId?: string) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ owner?: string; profile: UserProfile | null; loading: boolean; error?: string }>({ profile: null, loading: false });
  const [photo, setPhoto] = useState<{ path?: string; url: string | null; error?: string }>({ url: null });
  useEffect(() => {
    let active = true;
    setState({ owner: userId, profile: null, loading: !!userId });
    if (userId) void getProfile(userId).then(profile => {
      if (active) setState({ owner: userId, profile, loading: false });
    }).catch(() => {
      if (active) setState({ owner: userId, profile: null, loading: false, error: 'Your profile could not be loaded. Please try again.' });
    });
    return () => { active = false; };
  }, [userId, revision]);
  const profile = state.owner === userId ? state.profile : null;
  useEffect(() => {
    let active = true;
    setPhoto({ url: null });
    if (!profile?.avatar_path) return;
    const refresh = () => void getProfilePhotoUrl(profile).then(url => {
      if (active) setPhoto({ path: profile.avatar_path!, url });
    }).catch(() => {
      if (active) setPhoto({ path: profile.avatar_path!, url: null, error: 'Profile photo is unavailable. Please try again.' });
    });
    refresh();
    return () => { active = false; };
  }, [profile]);
  const onSaved = useCallback((next: UserProfile) => {
    if (next.user_id === userId) setState({ owner: userId, profile: next, loading: false });
  }, [userId]);
  return {
    profile, loading: !!userId && (state.owner !== userId || state.loading), error: state.owner === userId ? state.error : undefined,
    photoUrl: profile?.avatar_path === photo.path ? photo.url : null,
    photoError: profile?.avatar_path === photo.path ? photo.error : undefined,
    reload: () => setRevision(value => value + 1), onSaved,
  };
}
