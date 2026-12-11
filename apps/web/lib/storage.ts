import type { Storage } from "@movinghub/api";
import { createClient } from "@supabase/supabase-js";

const BUCKET = "mover-docs";

// Service-role client: server only. Uploads use one-time signed tokens; reads use 10-minute signed URLs.
const bucket = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
    .storage.from(BUCKET);

export const storage: Storage = {
  async uploadUrl(path) {
    const { data, error } = await bucket().createSignedUploadUrl(path);
    if (error) throw error;
    return { path: data.path, token: data.token };
  },
  async viewUrl(path) {
    const { data, error } = await bucket().createSignedUrl(path, 600);
    if (error) throw error;
    return data.signedUrl;
  },
};

export const DOCS_BUCKET = BUCKET;
