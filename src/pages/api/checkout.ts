import type { APIRoute } from 'astro';
import { supabase, supabaseAdmin } from '../../lib/supabase';
import { snap } from '../../lib/midtrans';

export const POST: APIRoute = async ({ request, cookies }) => {
  const accessToken = cookies.get('sb-access-token')?.value;
  if (!accessToken) {
    return new Response(JSON.stringify({ error: 'Silakan login terlebih dahulu' }), { status: 401 });
  }

  const { data: { user } } = await supabase.auth.getUser(accessToken);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Sesi tidak valid' }), { status: 401 });
  }

  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('full_name, phone')
    .eq('id', user.id)
    .single();

  const body = await request.json();
  const { items, total_price, booking_date, booking_time } = body;

  const bookingId = 'LUM' + Math.floor(100000 + Math.random() * 900000);

  // 1. Simpan pesanan ke Supabase (CREATE)
  const { error: dbError } = await supabaseAdmin.from('bookings').insert({
    id: '#' + bookingId,
    user_id: user.id,
    customer_name: profile?.full_name || 'Customer',
    customer_phone: profile?.phone || '-',
    booking_date,
    booking_time,
    items,
    total_price,
    payment_status: 'pending',
    booking_status: 'pending',
  });

  if (dbError) {
    return new Response(JSON.stringify({ error: dbError.message }), { status: 500 });
  }

  // 2. Minta Snap Token ke Midtrans
  const parameter = {
    transaction_details: {
      order_id: bookingId,
      gross_amount: total_price,
    },
    customer_details: {
      first_name: profile?.full_name || 'Customer',
      email: user.email,
      phone: profile?.phone || '',
    },
  };

  const transaction = await snap.createTransaction(parameter);

  // Simpan snap_token ke database
  await supabaseAdmin
    .from('bookings')
    .update({ snap_token: transaction.token })
    .eq('id', '#' + bookingId);

  return new Response(
    JSON.stringify({ token: transaction.token, bookingId: '#' + bookingId }),
    { status: 200 }
  );
};