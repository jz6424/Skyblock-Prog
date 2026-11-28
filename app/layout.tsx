import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource/jersey-15/400.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Skyblock Prog", template: "%s | Skyblock Prog" },
  description:
    "Look up a Hypixel SkyBlock player and get a prioritised list of what to do next, built from their live profile and community progression guides.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link href="/" className="wordmark">
            Skyblock Prog
          </Link>
          <nav>
            <Link href="/roadmap">Full roadmap</Link>
            <Link href="/money">Money making</Link>
            <Link href="/about">How it works</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <p>
            Not affiliated with Hypixel or Mojang. Player data comes from the public Hypixel API;
            advice is distilled from community guides and can lag behind game updates.
          </p>
        </footer>
      </body>
    </html>
  );
}
