export interface SupabaseHealthReport {
  configured: boolean;
  reachable: boolean;
  urlHost: string | null;
  statusLabel: "Cloud Connected" | "Unreachable (Offline Fallback Active)" | "Not Configured (Local Mode)";
  detail: string;
  checkedAt: string;
}

export async function checkSupabaseHealth(timeoutMs = 2000): Promise<SupabaseHealthReport> {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim();
  const checkedAt = new Date().toISOString();

  if (!url || !key) {
    return {
      configured: false,
      reachable: false,
      urlHost: null,
      statusLabel: "Not Configured (Local Mode)",
      detail: "Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env to enable cloud persistence.",
      checkedAt,
    };
  }

  let host: string | null = null;
  try {
    host = new URL(url).host;
  } catch {
    return {
      configured: false,
      reachable: false,
      urlHost: null,
      statusLabel: "Not Configured (Local Mode)",
      detail: "Configured VITE_SUPABASE_URL is invalid; local persistence remains active.",
      checkedAt,
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${url.replace(/\/$/, "")}/auth/v1/health`, {
      method: "GET",
      headers: { apikey: key },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok || res.status === 401 || res.status === 404) {
      return {
        configured: true,
        reachable: true,
        urlHost: host,
        statusLabel: "Cloud Connected",
        detail: `Connected cleanly to ${host}.`,
        checkedAt,
      };
    }

    return {
      configured: true,
      reachable: false,
      urlHost: host,
      statusLabel: "Unreachable (Offline Fallback Active)",
      detail: `${host} returned HTTP ${res.status}. Automatic localStorage fallback is protecting your session.`,
      checkedAt,
    };
  } catch {
    return {
      configured: true,
      reachable: false,
      urlHost: host,
      statusLabel: "Unreachable (Offline Fallback Active)",
      detail: `${host} is currently unreachable (DNS/paused/offline). Local persistence remains active with zero data loss.`,
      checkedAt,
    };
  }
}
