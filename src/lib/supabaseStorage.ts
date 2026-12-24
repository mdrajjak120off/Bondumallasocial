export type SupabaseMediaFolder =
  | 'avatars'
  | 'covers'
  | 'posts'
  | 'shorts'
  | 'marketplace'
  | 'ads'
  | 'documents'
  | 'general';

export interface SupabaseUploadResult {
  url: string;
  path: string;
  bucket: string;
  contentType: string;
  size: number;
}

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'audio/mpeg',
  'audio/webm',
]);

export const MAX_SUPABASE_UPLOAD_BYTES = 25 * 1024 * 1024;

/**
 * Uploads a media file through the server-side /api/supabase/storage/upload route.
 * Keeps SUPABASE_SECRET_KEY strictly on the server.
 */
export async function uploadMediaToSupabase(
  file: File,
  folder: SupabaseMediaFolder,
  idToken: string,
): Promise<SupabaseUploadResult> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error(`Unsupported file type: ${file.type || 'unknown'}`);
  }
  if (file.size <= 0 || file.size > MAX_SUPABASE_UPLOAD_BYTES) {
    throw new Error('File must be between 1 byte and 25 MB.');
  }
  if (!idToken) {
    throw new Error('Sign in is required to upload media.');
  }

  const formData = new FormData();
  formData.append('folder', folder);
  formData.append('file', file);

  const res = await fetch('/api/supabase/storage/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    body: formData,
  });

  const data = (await res.json().catch(() => ({}))) as Partial<SupabaseUploadResult> & {
    error?: string;
  };
  if (!res.ok || !data.url || !data.path) {
    throw new Error(data.error || 'Supabase media upload failed.');
  }

  return {
    url: data.url,
    path: data.path,
    bucket: data.bucket || 'bondhumela-media',
    contentType: data.contentType || file.type,
    size: Number(data.size || file.size),
  };
}
