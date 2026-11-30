import { getSupabaseClient } from './authApi';

export interface UserProfile { user_id: string; username: string; avatar_path: string | null }
export const PROFILE_PHOTO_MAX_BYTES = 2 * 1024 * 1024;
const BUCKET = 'profile-photos';
const PHOTO_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export function normalizeUsername(value: string): string {
  const username = value.trim().replace(/^@/, '').toLowerCase();
  if (!/^[a-z0-9_]{3,24}$/.test(username)) throw new Error('Use 3–24 letters, numbers, or underscores for your username.');
  return username;
}

export function validateProfilePhoto(photo: File) {
  if (!PHOTO_TYPES[photo.type]) throw new Error('Choose a JPEG, PNG, or WebP photo.');
  if (!photo.size || photo.size > PROFILE_PHOTO_MAX_BYTES) throw new Error('Choose a photo smaller than 2 MB.');
}

export async function getProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await getSupabaseClient().from('user_profiles').select('user_id,username,avatar_path').eq('user_id', userId).maybeSingle();
  if (error) throw new Error('Your profile could not be loaded. Please try again.');
  return data;
}

export async function getProfilePhotoUrl(profile: UserProfile): Promise<string | null> {
  if (!profile.avatar_path) return null;
  if (!profile.avatar_path.startsWith(`${profile.user_id}/`)) throw new Error('Profile photo is unavailable.');
  const { data } = getSupabaseClient().storage.from(BUCKET).getPublicUrl(profile.avatar_path);
  return data.publicUrl;
}

export async function saveProfile(userId: string, input: { username: string; photo?: File; removePhoto?: boolean }): Promise<UserProfile> {
  const username = normalizeUsername(input.username);
  if (input.photo) validateProfilePhoto(input.photo);
  const client = getSupabaseClient();
  const existing = await getProfile(userId);
  let avatarPath = input.removePhoto ? null : existing?.avatar_path ?? null;
  let uploaded: string | null = null;
  if (input.photo) {
    uploaded = `${userId}/${crypto.randomUUID()}.${PHOTO_TYPES[input.photo.type]}`;
    const { error } = await client.storage.from(BUCKET).upload(uploaded, input.photo, { contentType: input.photo.type, upsert: false });
    if (error) throw new Error('Your photo could not be uploaded. Your profile has not changed.');
    avatarPath = uploaded;
  }
  const { data, error } = await client.from('user_profiles').upsert({ user_id: userId, username, avatar_path: avatarPath }, { onConflict: 'user_id' })
    .select('user_id,username,avatar_path').single();
  if (error) {
    if (uploaded) await client.storage.from(BUCKET).remove([uploaded]).catch(() => {});
    throw new Error(error.code === '23505' ? 'That username is already taken. Choose another one.' : 'Your profile could not be saved. Please try again.');
  }
  if (existing?.avatar_path && existing.avatar_path !== avatarPath) {
    // A failed cleanup must not turn a successfully saved profile into an apparent failure.
    await client.storage.from(BUCKET).remove([existing.avatar_path]).catch(() => {});
  }
  return data;
}
