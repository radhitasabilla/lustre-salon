import midtransClient from 'midtrans-client';

export const snap = new midtransClient.Snap({
  isProduction: false,
  serverKey: import.meta.env.MIDTRANS_SERVER_KEY,
  clientKey: import.meta.env.PUBLIC_MIDTRANS_CLIENT_KEY,
});