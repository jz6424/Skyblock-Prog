import { NextResponse, type NextRequest } from "next/server";

/**
 * Optional password gate for a privately hosted copy.
 *
 * Set SITE_PASSWORD on the host and every page asks the browser for a
 * password (HTTP Basic auth; any username works). Leave it unset, as in
 * local development, and the site is open.
 */

async function digest(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

/** Compare by hash so the check takes the same time whatever was typed. */
async function matches(given: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([digest(given), digest(expected)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function proxy(request: NextRequest) {
  const password = process.env.SITE_PASSWORD;
  if (!password) return NextResponse.next();

  const header = request.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    try {
      const decoded = atob(header.slice(6));
      const given = decoded.slice(decoded.indexOf(":") + 1);
      if (await matches(given, password)) return NextResponse.next();
    } catch {
      /* malformed header: fall through to the prompt */
    }
  }
  return new NextResponse("Password required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Skyblock Prog", charset="UTF-8"' },
  });
}

export const config = {
  // Everything except the health check the host pings.
  matcher: ["/((?!api/health).*)"],
};
