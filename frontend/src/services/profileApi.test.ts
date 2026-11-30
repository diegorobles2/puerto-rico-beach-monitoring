import { beforeEach, describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => ({ select: vi.fn(), eq: vi.fn(), upsert: vi.fn(), maybeSingle: vi.fn(), single: vi.fn(), upload: vi.fn(), remove: vi.fn(), getPublicUrl: vi.fn() }));
vi.mock('./authApi', () => ({ getSupabaseClient: () => ({
  from: () => sdk, storage: { from: () => sdk },
}) }));
import { getProfilePhotoUrl, normalizeUsername, saveProfile, validateProfilePhoto } from './profileApi';

const userId = '11111111-1111-4111-8111-111111111111';
const oldPath = `${userId}/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png`;
const profile = { user_id: userId, username: 'diego', avatar_path: oldPath };
beforeEach(() => {
  vi.clearAllMocks();
  sdk.select.mockReturnValue(sdk); sdk.eq.mockReturnValue(sdk); sdk.upsert.mockReturnValue(sdk);
  sdk.maybeSingle.mockResolvedValue({ data: profile, error: null });
  sdk.single.mockResolvedValue({ data: profile, error: null });
  sdk.upload.mockResolvedValue({ error: null }); sdk.remove.mockResolvedValue({ error: null });
});

describe('profile persistence', () => {
  it('canonicalizes handles and rejects invalid ones before requests', async () => {
    expect(normalizeUsername(' @DiEgO_2 ')).toBe('diego_2');
    await expect(saveProfile(userId, { username: 'not valid' })).rejects.toThrow('3–24');
    expect(sdk.upsert).not.toHaveBeenCalled();
  });
  it('rejects non-image and oversized photos', () => {
    expect(() => validateProfilePhoto(new File(['<svg/>'], 'photo.svg', { type: 'image/svg+xml' }))).toThrow('JPEG');
    expect(() => validateProfilePhoto(new File([new Uint8Array(2097153)], 'large.png', { type: 'image/png' }))).toThrow('2 MB');
  });
  it('preserves the existing photo on a username-only update', async () => {
    await saveProfile(userId, { username: '@DiEgO' });
    expect(sdk.upsert).toHaveBeenCalledWith({ ...profile }, { onConflict: 'user_id' });
    expect(sdk.upload).not.toHaveBeenCalled();
    expect(sdk.remove).not.toHaveBeenCalled();
  });
  it('reports reserved usernames and removes only the staged photo after a failed save', async () => {
    sdk.single.mockResolvedValue({ data: null, error: { code: '23505', message: 'private provider text' } });
    await expect(saveProfile(userId, { username: 'taken', photo: new File(['png'], 'photo.png', { type: 'image/png' }) })).rejects.toThrow('already taken');
    const staged = sdk.upload.mock.calls[0][0];
    expect(staged).toMatch(new RegExp(`^${userId}/.+\\.png$`));
    expect(sdk.remove).toHaveBeenCalledExactlyOnceWith([staged]);
    expect(sdk.remove).not.toHaveBeenCalledWith([oldPath]);
  });
  it('does not save a profile when upload fails', async () => {
    sdk.upload.mockResolvedValue({ error: { message: 'private upload detail' } });
    await expect(saveProfile(userId, { username: 'diego', photo: new File(['png'], 'photo.png', { type: 'image/png' }) })).rejects.toThrow('profile has not changed');
    expect(sdk.upsert).not.toHaveBeenCalled();
    expect(sdk.remove).not.toHaveBeenCalled();
  });
  it('removes the old photo only after profile removal succeeds', async () => {
    await saveProfile(userId, { username: 'diego', removePhoto: true });
    expect(sdk.upsert).toHaveBeenCalledWith({ ...profile, avatar_path: null }, { onConflict: 'user_id' });
    expect(sdk.remove).toHaveBeenCalledWith([oldPath]);
    expect(sdk.single.mock.invocationCallOrder[0]).toBeLessThan(sdk.remove.mock.invocationCallOrder[0]);
  });
  it('rejects an avatar path that does not belong to the profile author', async () => {
    await expect(getProfilePhotoUrl({ ...profile, avatar_path: 'other/account.png' })).rejects.toThrow('unavailable');
    expect(sdk.getPublicUrl).not.toHaveBeenCalled();
  });
  it('uses public image URLs so other users can see report-author photos', async () => {
    sdk.getPublicUrl.mockReturnValue({ data: { publicUrl: 'https://fixture.test/public-image' } });
    expect(await getProfilePhotoUrl(profile)).toBe('https://fixture.test/public-image');
    expect(sdk.getPublicUrl).toHaveBeenCalledWith(oldPath);
  });
});
