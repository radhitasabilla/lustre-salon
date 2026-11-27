import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
const supabaseSecretKey = import.meta.env.SUPABASE_SECRET_KEY;

// Client untuk browser / user biasa
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Client admin dengan akses penuh untuk API server (bypass RLS)
export const supabaseAdmin = createClient(supabaseUrl, supabaseSecretKey);