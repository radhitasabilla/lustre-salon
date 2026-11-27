import type { APIRoute } from 'astro';
import { supabaseAdmin } from '../../lib/supabase';

export const POST: APIRoute = async ({ request }) => {
  const isFormRequest = request.headers.get('content-type')?.includes('multipart/form-data') ?? false;
  const body = isFormRequest ? await request.formData() : await request.json();
  const getValue = (key: string) => body instanceof FormData ? body.get(key) : body[key];
  const getString = (key: string) => {
    const value = getValue(key);
    return typeof value === 'string' ? value : '';
  };
  const action = getValue('action');

  // --- CRUD BOOKINGS ---
  if (action === 'complete_booking') {
    await supabaseAdmin.from('bookings').update({ booking_status: 'completed' }).eq('id', getValue('id'));
    return new Response(JSON.stringify({ success: true }));
  }

  if (action === 'delete_booking') {
    await supabaseAdmin.from('bookings').delete().eq('id', getValue('id'));
    return new Response(JSON.stringify({ success: true }));
  }

  // --- CRUD SERVICES ---
  if (action === 'add_service' || action === 'edit_service') {
    let imageUrl: string | undefined;
    const image = getValue('image');
    if (image instanceof File && image.size > 0) {
      if (!image.type.startsWith('image/')) {
        return Response.json({ error: 'File yang diunggah harus berupa gambar.' }, { status: 400 });
      }
      if (image.size > 10 * 1024 * 1024) {
        return Response.json({ error: 'Ukuran gambar maksimal 10 MB.' }, { status: 400 });
      }

      const safeFileName = image.name.split(/[\\/]/).pop()?.replace(/[^\w.-]/g, '_') || 'image';
      const filePath = `${Date.now()}-${crypto.randomUUID()}-${safeFileName}`;
      const { error: uploadError } = await supabaseAdmin.storage
        .from('service-images')
        .upload(filePath, image, { contentType: image.type, upsert: false });

      if (uploadError) {
        return Response.json({ error: `Gagal mengunggah gambar: ${uploadError.message}` }, { status: 500 });
      }

      const { data } = supabaseAdmin.storage.from('service-images').getPublicUrl(filePath);
      imageUrl = data.publicUrl;
    }

    const serviceData = {
      name: getString('name'),
      description: getString('description'),
      duration: getString('duration'),
      price: Number(getString('price')),
      ...(imageUrl ? { image_url: imageUrl } : {}),
    };

    if (action === 'add_service') {
      const { error } = await supabaseAdmin.from('services').insert({
        ...serviceData,
        image_url: imageUrl || '/images/haircut.jpg',
      });
      if (error) return Response.json({ error: error.message }, { status: 500 });
    } else {
      const { error } = await supabaseAdmin.from('services').update(serviceData).eq('id', getValue('id'));
      if (error) return Response.json({ error: error.message }, { status: 500 });
    }
    return Response.json({ success: true });
  }

  if (action === 'delete_service') {
    await supabaseAdmin.from('services').delete().eq('id', getValue('id'));
    return new Response(JSON.stringify({ success: true }));
  }

  return new Response(JSON.stringify({ error: 'Action tidak dikenal' }), { status: 400 });
};