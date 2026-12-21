import { API_URL } from '@env'

export async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  // Pour un FormData (envoi de fichier), on ne met pas de Content-Type :
  // fetch écrit lui-même « multipart/form-data; boundary=… ».
  const isForm = options.body instanceof FormData;

  const res = await fetch(API_URL + path, {
    ...options,
    headers: {
      ...(isForm ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers,
    },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? `Erreur ${res.status}`);
  return body as T;
}
