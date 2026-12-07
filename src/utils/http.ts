export interface HttpJsonResult {
  ok: boolean;
  status: number;
  data: Record<string, unknown>;
}

function sendViaXhr(
  url: string,
  init?: RequestInit
): Promise<{ ok: boolean; status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(init?.method || 'GET', url, true);
    xhr.withCredentials = true;

    const headers = init?.headers;
    if (headers instanceof Headers) {
      headers.forEach((v, k) => {
        xhr.setRequestHeader(k, v);
      });
    } else if (headers && typeof headers === 'object') {
      Object.entries(headers as Record<string, string>).forEach(([k, v]) => {
        if (v !== undefined && v !== null) {
          xhr.setRequestHeader(k, String(v));
        }
      });
    }

    xhr.onload = () => {
      resolve({
        ok: xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
        text: xhr.responseText || '',
      });
    };
    xhr.onerror = () => {
      reject(new Error('XHR_NETWORK_ERROR'));
    };
    xhr.ontimeout = () => {
      reject(new Error('XHR_TIMEOUT'));
    };
    xhr.timeout = 20000;
    xhr.send((init?.body as Document | XMLHttpRequestBodyInit | null) ?? null);
  });
}

async function rawRequest(
  url: string,
  init?: RequestInit
): Promise<{ ok: boolean; status: number; text: string }> {
  try {
    const res = await fetch(url, {
      credentials: 'same-origin',
      cache: 'no-store',
      ...init,
    });
    if (res.status === 0) {
      throw new Error('FETCH_OPAQUE');
    }
    const text = await res.text();
    if (!res.ok && text.trim().startsWith('<')) {
      try {
        const xhrRes = await sendViaXhr(url, init);
        if (xhrRes.ok || !xhrRes.text.trim().startsWith('<')) {
          return xhrRes;
        }
      } catch {
        // Keep original response if XHR fallback also fails
      }
    }
    return { ok: res.ok, status: res.status, text };
  } catch {
    return sendViaXhr(url, init);
  }
}

export async function httpJson(
  url: string,
  init?: RequestInit
): Promise<HttpJsonResult> {
  const attempt = async (): Promise<HttpJsonResult> => {
    const { ok, status, text } = await rawRequest(url, init);
    if (status === 502 || status === 503 || status === 504) {
      throw new Error(`HTTP_TRANSIENT_${status}`);
    }

    const trimmed = text.trim();
    if (!trimmed) {
      return { ok, status, data: {} };
    }

    if (trimmed.startsWith('<')) {
      if (status === 403) {
        return {
          ok: false,
          status: 403,
          data: {
            code: 'UPSTREAM_HTML_403',
            error:
              "La requête a été bloquée avant d'atteindre le serveur (HTTP 403). Rechargez la page, ouvrez l'aperçu dans un nouvel onglet, ou désactivez temporairement votre extension navigateur qui intercepte les requêtes.",
          },
        };
      }
      return {
        ok: false,
        status: ok ? 503 : status || 503,
        data: {
          code: `UPSTREAM_HTML_${status || 503}`,
          error:
            "Le serveur d'authentification est inaccessible sur cet hébergement (réponse HTML au lieu de JSON). Rechargez la page puis réessayez.",
        },
      };
    }

    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      return { ok, status, data: parsed };
    } catch {
      return {
        ok: false,
        status: status || 500,
        data: {
          error: `Réponse serveur inattendue (HTTP ${status}).`,
        },
      };
    }
  };

  try {
    return await attempt();
  } catch (firstErr) {
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    try {
      return await attempt();
    } catch {
      throw firstErr;
    }
  }
}
