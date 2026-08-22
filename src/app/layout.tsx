import type { Metadata } from "next";
import { AuthProvider } from "@/contexts/auth-context";
import { ChatProvider } from "@/contexts/chat-context";
import "./globals.css";

export const metadata: Metadata = {
  title: "Synapse Chat - Real-Time Messaging",
  description: "A premium, lightning-fast real-time messaging application powered by Next.js and Socket.io.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <ChatProvider>
            {children}
          </ChatProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
