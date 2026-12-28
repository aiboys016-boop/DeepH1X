interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

const SECURITY_HEADERS: Record<string, string> = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
};

function withSecurityHeaders(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(k)) headers.set(k, v);
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    // Preserve clean /store/<slug> URLs (and Next.js App Router RSC prefetches)
    // while serving static /store/index.html or /store/index.txt.
    // Client page reads the slug directly from window.location.pathname or ?s=.
    if (/^\/store\/[^/]+\/index\.txt$/.test(pathname)) {
      const rewritten = new URL("/store/index.txt", url.origin);
      rewritten.search = url.search;
      const assetRes = await env.ASSETS.fetch(new Request(rewritten.toString(), request));
      return withSecurityHeaders(assetRes);
    }
    if (/^\/store\/[^/]+\/?$/.test(pathname) && !pathname.includes(".")) {
      const rewritten = new URL("/store/", url.origin);
      rewritten.search = url.search;
      const assetRes = await env.ASSETS.fetch(new Request(rewritten.toString(), request));
      return withSecurityHeaders(assetRes);
    }

    const res = await env.ASSETS.fetch(request);
    return withSecurityHeaders(res);
  },
};

export default worker;
