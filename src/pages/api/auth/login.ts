import type { APIRoute } from 'astro';
import { supabase, supabaseAdmin } from '../../../lib/supabase';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const formData = await request.formData();
  const email = formData.get('email')?.toString() || '';
  const password = formData.get('password')?.toString() || '';

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.session) {
    const normalizedEmail = email.trim().toLowerCase();
    const perPage = 1000;
    let page = 1;
    let accountExists = false;

    while (!accountExists) {
      const { data: users, error: usersError } = await supabaseAdmin.auth.admin.listUsers({
        page,
        perPage,
      });

      if (usersError) {
        return Response.json(
          { error: 'Gagal memverifikasi akun. Silakan coba lagi.' },
          { status: 500 },
        );
      }

      accountExists = users.users.some(
        (user) => user.email?.toLowerCase() === normalizedEmail,
      );

      if (accountExists || users.users.length < perPage) {
        break;
      }

      page += 1;
    }

    return Response.json(
      {
        error: accountExists
          ? 'Kata sandi salah. Silakan coba lagi.'
          : 'Akun tidak ditemukan. Silakan daftar terlebih dahulu.',
      },
      { status: accountExists ? 401 : 404 },
    );
  }

  // Simpan token sesi di cookie browser
  cookies.set('sb-access-token', data.session.access_token, { path: '/', httpOnly: true });
  cookies.set('sb-refresh-token', data.session.refresh_token, { path: '/', httpOnly: true });

  // Cek role user di tabel profiles
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .single();

  if (profile?.role === 'admin') {
    return redirect('/admin');
  }

  return redirect('/');
};