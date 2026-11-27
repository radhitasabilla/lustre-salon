import type { APIRoute } from 'astro';
import { supabase, supabaseAdmin } from '../../lib/supabase';

export const POST: APIRoute = async ({ request, cookies }) => {
  const accessToken = cookies.get('sb-access-token')?.value;
  if (!accessToken) {
    return new Response(JSON.stringify({ error: 'Silakan login terlebih dahulu' }), { status: 401 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
  if (authError || !user) {
    return new Response(JSON.stringify({ error: 'Sesi tidak valid' }), { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Request tidak valid' }), { status: 400 });
  }

  if (
    !body ||
    typeof body !== 'object' ||
    !('id' in body) ||
    typeof body.id !== 'string' ||
    !body.id.trim()
  ) {
    return new Response(JSON.stringify({ error: 'ID booking tidak valid' }), { status: 400 });
  }

  const { data: deletedBookings, error: deleteError } = await supabaseAdmin
    .from('bookings')
    .delete()
    .eq('id', body.id)
    .eq('user_id', user.id)
    .eq('payment_status', 'pending')
    .select('id');

  if (deleteError) {
    return new Response(JSON.stringify({ error: deleteError.message }), { status: 500 });
  }

  if (!deletedBookings?.length) {
    return new Response(
      JSON.stringify({ error: 'Pesanan tidak ditemukan atau tidak dapat dibatalkan' }),
      { status: 404 }
    );
  }

  return new Response(JSON.stringify({ success: true }), { status: 200 });
};
