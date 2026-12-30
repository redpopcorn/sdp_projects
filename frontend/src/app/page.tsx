import React from 'react';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default function Home() {
  if (existsSync(join(process.cwd(), 'public', 'mentor.html'))) {
    redirect('/mentor.html');
  }
  return (
    <main style={{maxWidth: 680, margin: '12vh auto', padding: 24}}>
      <h1>KIET Mentor</h1>
      <p>Build the public knowledge base once from the repository root.</p>
      <pre>python -m pip install -r mentor/requirements.txt</pre>
      <pre>python mentor/build.py</pre>
      <p>Restart the frontend after building. See the README for offline and AI options.</p>
    </main>
  );
}
