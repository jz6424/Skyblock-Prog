import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

/** The search form posts here so it works without JavaScript. */
export function GET(request: NextRequest) {
  const name = (request.nextUrl.searchParams.get("name") ?? "").trim();
  redirect(name ? `/player/${encodeURIComponent(name)}` : "/");
}
