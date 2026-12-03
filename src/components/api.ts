/** Chamada à API do próprio app; devolve a mensagem de erro do servidor quando houver. */
export async function callApi(path: string, init: RequestInit = {}): Promise<{ ok: boolean; error?: string }> {
  try {
    const response = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
    });
    if (response.ok) return { ok: true };
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    return { ok: false, error: body.error ?? `Erro ${response.status}` };
  } catch {
    return { ok: false, error: "Não foi possível falar com o servidor." };
  }
}
