/** Private file storage (Supabase Storage in the app, a fake in tests). Paths are bucket-relative. */
export type Storage = {
  uploadUrl(path: string): Promise<{ path: string; token: string }>;
  viewUrl(path: string): Promise<string>;
};
