const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const SESSION_DURATION_MS = 60 * 1000;

export interface PhotoData {
  _id: string;
  caption: string;
  date: string;
  chapter: string;
  favorite: boolean;
  order: number;
  createdAt: string;
  updatedAt?: string;
}

export function getSessionExpiresAt(): number {
  if (typeof window === 'undefined') return 0;
  const stored =
    sessionStorage.getItem('purnima-session-expires-at') ||
    localStorage.getItem('purnima-session-expires-at');
  return Number(stored) || 0;
}

export function getSecret(): string {
  if (typeof window === 'undefined') return '';
  if (getSessionExpiresAt() <= Date.now()) return '';
  return (
    sessionStorage.getItem('purnima-secret') ||
    localStorage.getItem('purnima-secret') ||
    ''
  );
}

function getAuthHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
  const secret = getSecret();
  return {
    'x-album-secret': secret,
    'x-album-session-expires-at': String(getSessionExpiresAt()),
    ...extraHeaders,
  };
}

export async function fetchPhotos(): Promise<PhotoData[]> {
  try {
    const res = await fetch(`${API_BASE}/api/photos`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      let errMsg = `Failed to fetch photos (${res.status})`;
      try {
        const json = await res.json();
        if (json.error) errMsg = json.error;
      } catch {}
      throw new Error(errMsg);
    }
    return res.json();
  } catch (err: any) {
    if (err.message && err.message.includes('Failed to fetch')) {
      throw new Error(`Cannot reach backend server at ${API_BASE}. Check VITE_API_URL environment variable.`);
    }
    throw err;
  }
}

export async function uploadPhoto(
  file: Blob,
  metadata: { caption?: string; date?: string; chapter?: string; favorite?: boolean }
): Promise<PhotoData> {
  const form = new FormData();
  form.append('photo', file, 'photo.jpg');
  if (metadata.caption !== undefined) form.append('caption', metadata.caption);
  if (metadata.date !== undefined) form.append('date', metadata.date);
  if (metadata.chapter !== undefined) form.append('chapter', metadata.chapter);
  if (metadata.favorite !== undefined) form.append('favorite', String(metadata.favorite));

  try {
    const res = await fetch(`${API_BASE}/api/photos`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: form,
    });
    if (!res.ok) {
      let errorMsg = `Upload failed (${res.status} ${res.statusText})`;
      try {
        const json = await res.json();
        if (json.error) errorMsg = json.error;
      } catch {}
      throw new Error(errorMsg);
    }
    return res.json();
  } catch (err: any) {
    if (err.message && err.message.includes('Failed to fetch')) {
      throw new Error(`Cannot reach backend server at ${API_BASE}. Verify backend is live and CORS is configured.`);
    }
    throw err;
  }
}

export async function deletePhotoApi(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/photos/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error('Failed to delete photo');
}

export async function updatePhotoApi(
  id: string,
  data: Partial<Pick<PhotoData, 'caption' | 'date' | 'chapter' | 'favorite' | 'order'>>
): Promise<PhotoData> {
  const res = await fetch(`${API_BASE}/api/photos/${id}`, {
    method: 'PATCH',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update photo');
  return res.json();
}

export async function reorderPhotosApi(
  photos: { _id: string; order: number }[]
): Promise<void> {
  const res = await fetch(`${API_BASE}/api/photos/reorder`, {
    method: 'PATCH',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ photos }),
  });
  if (!res.ok) throw new Error('Failed to reorder photos');
}

export function imageUrl(id: string): string {
  const secret = getSecret();
  const expiresAt = getSessionExpiresAt();
  return `${API_BASE}/api/photos/${id}/image?secret=${encodeURIComponent(secret)}&expiresAt=${expiresAt}`;
}
