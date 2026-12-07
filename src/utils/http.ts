export interface HttpJsonResult {
  ok: boolean;
  status: number;
  data: Record<string, unknown>;
}

export interface HttpJsonOptions extends RequestInit {
  timeoutMs?: number;
  retries?: number;
}

function sendViaXhr(
  url: string,
  init?: HttpJsonOptions
): Promise<{ ok: boolean; status: number; text: string }> {
  const timeoutMs = init?.timeoutMs ?? 25000;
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
      reject(new Error('REQUEST_TIMEOUT'));
    };
    xhr.timeout = timeoutMs;
    xhr.send((init?.body as Document | XMLHttpRequestBodyInit | null) ?? null);
  });
}

async function rawRequest(
  url: string,
  init?: HttpJsonOptions
): Promise<{ ok: boolean; status: number; text: string }> {
  const timeoutMs = init?.timeoutMs ?? 25000;
  const controller = new AbortController();
  let timedOut = false;
  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const { timeoutMs: _t, retries: _r, ...fetchInit } = init || {};

  try {
    const res = await fetch(url, {
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
      ...fetchInit,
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
  } catch (err) {
    if (timedOut) {
      throw new Error('REQUEST_TIMEOUT');
    }
    // Only fall back to XHR when fetch itself failed/was intercepted, not if caller aborted
    if (fetchInit.signal?.aborted) {
      throw err;
    }
    return sendViaXhr(url, init);
  } finally {
    window.clearTimeout(timer);
  }
}

export async function httpJson(
  url: string,
  init?: HttpJsonOptions
): Promise<HttpJsonResult> {
  const maxRetries = init?.retries ?? 1;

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
    const msg = firstErr instanceof Error ? firstErr.message : '';
    if (maxRetries <= 0 || msg === 'REQUEST_TIMEOUT') {
      throw firstErr;
    }
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    try {
      return await attempt();
    } catch {
      throw firstErr;
    }
  }
}
