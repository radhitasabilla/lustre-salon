import type { APIRoute } from 'astro';
import { supabaseAdmin } from '../../lib/supabase';

export const POST: APIRoute = async ({ request }) => {
  const body = await request.json();
  const { order_id, transaction_status, fraud_status } = body;

  let paymentStatus = 'pending';

  if (transaction_status === 'capture' || transaction_status === 'settlement') {
    if (fraud_status === 'accept' || !fraud_status) {
      paymentStatus = 'paid';
    }
  } else if (['cancel', 'deny', 'expire'].includes(transaction_status)) {
    paymentStatus = 'failed';
  }

  // Update status pembayaran di Supabase
  await supabaseAdmin
    .from('bookings')
    .update({ payment_status: paymentStatus })
    .eq('id', '#' + order_id.replace('#', ''));

  return new Response(JSON.stringify({ received: true }), { status: 200 });
};