import type { APIRoute } from 'astro';
import { supabase, supabaseAdmin } from '../../lib/supabase';

export const POST: APIRoute = async ({ request, cookies }) => {
  const accessToken = cookies.get('sb-access-token')?.value;
  if (!accessToken) {
    return Response.json(
      { error: 'Silakan login terlebih dahulu untuk menulis ulasan.' },
      { status: 401 },
    );
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
  if (authError || !user) {
    return Response.json(
      { error: 'Silakan login terlebih dahulu untuk menulis ulasan.' },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Permintaan tidak valid.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Permintaan tidak valid.' }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  const comment = typeof payload.comment === 'string' ? payload.comment.trim() : '';
  const rating = payload.rating;

  if (!comment || typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return Response.json({ error: 'Rating 1–5 dan komentar wajib diisi.' }, { status: 400 });
  }

  if (comment.length > 2000) {
    return Response.json({ error: 'Komentar maksimal 2000 karakter.' }, { status: 400 });
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    return Response.json({ error: profileError.message }, { status: 500 });
  }

  const customerName = profile?.full_name?.trim() || user.email || '';
  if (!customerName) {
    return Response.json({ error: 'Nama akun tidak tersedia untuk ulasan.' }, { status: 400 });
  }
  if (customerName.length > 100) {
    return Response.json({ error: 'Nama akun maksimal 100 karakter.' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from('testimonials')
    .insert({ user_id: user.id, customer_name: customerName, rating, comment })
    .select('id, customer_name, rating, comment, created_at')
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ testimonial: data }, { status: 201 });
};
