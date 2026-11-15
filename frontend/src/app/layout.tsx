import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'AI Academic Advisor',
  description: 'AI-Powered Student Academic Advisor',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: 0, padding: 0 }}>
        {children}
      </body>
    </html>
  );
}
