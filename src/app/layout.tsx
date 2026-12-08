import type { Metadata, Viewport } from "next";
import "@fontsource/bebas-neue/400.css";
import "@fontsource/special-elite/400.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/600.css";
import "@fontsource-variable/inter";
import "./globals.css";
import { GlobalSoundToggle } from "@/components/sound-toggle";

export const metadata: Metadata = {
  title: "Last Alibi — Interrogate an AI suspect",
  description:
    "Sit across the table. Read her face. She's reading yours. A live interrogation game with an AI suspect.",
};

export const viewport: Viewport = {
  themeColor: "#050608",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="grain min-h-full overflow-x-hidden bg-ink">
        {children}
        <GlobalSoundToggle />
      </body>
    </html>
  );
}
