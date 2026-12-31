import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { FamilyPhoto, PhotoCategory } from '../types/family';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const ENV_FAMILY_TITLE = (import.meta.env.VITE_FAMILY_TITLE as string | undefined) || '2027 我们的家 · 云团圆';
const ENV_PASSCODE = (import.meta.env.VITE_FAMILY_PASSCODE as string | undefined) || '2027';
const ENV_ADMIN_PASSCODE = (import.meta.env.VITE_ADMIN_PASSCODE as string | undefined) || '202788';

export const IS_SUPABASE_MODE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let supabaseClient: SupabaseClient | null = null;
function getSupabase(): SupabaseClient {
  if (!supabaseClient) {
    supabaseClient = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!);
  }
  return supabaseClient;
}

export interface UploadPhotoInput {
  memberName: string;
  relation: string;
  city: string;
  blessing: string;
  category: PhotoCategory;
  imageDataUrl: string;
}

export async function getRoomMeta(): Promise<{ familyTitle: string; mode: 'supabase' | 'local' }> {
  if (IS_SUPABASE_MODE) {
    return { familyTitle: ENV_FAMILY_TITLE, mode: 'supabase' };
  }
  try {
    const res = await fetch('/api/info');
    if (res.ok) {
      const data = await res.json();
      return { familyTitle: data.familyTitle || ENV_FAMILY_TITLE, mode: 'local' };
    }
  } catch {
    // fallback
  }
  return { familyTitle: ENV_FAMILY_TITLE, mode: 'local' };
}

export async function verifyPasscode(passcode: string): Promise<{ ok: boolean; isAdmin: boolean }> {
  const clean = passcode.trim();
  if (IS_SUPABASE_MODE) {
    const isAdmin = clean === ENV_ADMIN_PASSCODE;
    const ok = clean === ENV_PASSCODE || isAdmin;
    return { ok, isAdmin };
  }
  const res = await fetch('/api/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode: clean }),
  });
  if (!res.ok) return { ok: false, isAdmin: false };
  return res.json();
}

export async function listFamilyPhotos(passcode: string): Promise<FamilyPhoto[]> {
  if (IS_SUPABASE_MODE) {
    const sb = getSupabase();
    const { data, error } = await sb
      .from('family_photos')
      .select('*')
      .eq('room_code', ENV_PASSCODE)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((row) => ({
      id: row.id,
      memberName: row.member_name,
      relation: row.relation,
      city: row.city,
      blessing: row.blessing,
      category: row.category as PhotoCategory,
      imageUrl: row.image_url,
      createdAt: row.created_at,
    }));
  }

  const res = await fetch('/api/photos', {
    headers: { 'x-family-passcode': passcode },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || '无法读取照片墙');
  }
  const data = await res.json();
  return data.photos || [];
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mime = /data:(.*?);base64/.exec(header)?.[1] || 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export async function uploadFamilyPhoto(
  passcode: string,
  input: UploadPhotoInput
): Promise<FamilyPhoto> {
  if (IS_SUPABASE_MODE) {
    const sb = getSupabase();
    const id = `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const filePath = `${ENV_PASSCODE}/${id}.jpg`;
    const blob = dataUrlToBlob(input.imageDataUrl);
    const { error: upErr } = await sb.storage
      .from('family-photos')
      .upload(filePath, blob, { contentType: 'image/jpeg', upsert: false });
    if (upErr) throw new Error(`上传图片失败：${upErr.message}`);

    const { data: pub } = sb.storage.from('family-photos').getPublicUrl(filePath);
    const record = {
      id,
      room_code: ENV_PASSCODE,
      member_name: input.memberName.trim(),
      relation: input.relation.trim() || '家人',
      city: input.city.trim(),
      blessing: input.blessing.trim() || '新春快乐，阖家团圆！',
      category: input.category,
      image_url: pub.publicUrl,
    };
    const { data, error: dbErr } = await sb
      .from('family_photos')
      .insert(record)
      .select()
      .single();
    if (dbErr) throw new Error(`保存记录失败：${dbErr.message}`);

    return {
      id: data.id,
      memberName: data.member_name,
      relation: data.relation,
      city: data.city,
      blessing: data.blessing,
      category: data.category as PhotoCategory,
      imageUrl: data.image_url,
      createdAt: data.created_at,
    };
  }

  const res = await fetch('/api/photos', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-family-passcode': passcode,
    },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || '上传失败，请重试');
  return data.photo;
}

export async function deleteFamilyPhoto(
  passcode: string,
  adminPasscode: string,
  id: string
): Promise<void> {
  if (IS_SUPABASE_MODE) {
    if (adminPasscode.trim() !== ENV_ADMIN_PASSCODE && passcode.trim() !== ENV_ADMIN_PASSCODE) {
      throw new Error('管理口令不正确');
    }
    const sb = getSupabase();
    const { error } = await sb.from('family_photos').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }

  const res = await fetch(`/api/photos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      'x-family-passcode': passcode,
      'x-admin-passcode': adminPasscode,
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || '删除失败');
  }
}

export async function clearSamplePhotos(passcode: string, adminPasscode: string): Promise<void> {
  if (IS_SUPABASE_MODE) return;
  const res = await fetch('/api/clear-samples', {
    method: 'POST',
    headers: {
      'x-family-passcode': passcode,
      'x-admin-passcode': adminPasscode,
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || '清空示例失败');
  }
}
