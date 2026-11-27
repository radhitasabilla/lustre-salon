import type { APIRoute } from 'astro';
import { supabase, supabaseAdmin } from '../../../lib/supabase';

export const POST: APIRoute = async ({ request, redirect }) => {
  const formData = await request.formData();
  const fullName = formData.get('full_name')?.toString() || '';
  const phone = formData.get('phone')?.toString() || '';
  const email = formData.get('email')?.toString() || '';
  const password = formData.get('password')?.toString() || '';

  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error || !data.user) {
    return redirect(`/register?error=${encodeURIComponent(error?.message || 'Gagal daftar')}`);
  }

  // Simpan nama, no HP, dan role default 'customer' ke tabel profiles
  await supabaseAdmin.from('profiles').insert({
    id: data.user.id,
    full_name: fullName,
    phone: phone,
    role: 'customer',
  });

  return redirect('/login?registered=true');
};