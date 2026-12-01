import type { Metadata } from "next";
import { AuthProvider } from "@/components/AuthProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stream — Listen Together",
  description:
    "Create a room, invite friends, and listen to the same YouTube song in sync. Audio only, with roles and permissions.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#121212] text-white">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
