/** Lets the host check the server is up without the site password. */
export function GET() {
  return Response.json({ ok: true });
}
