import React from 'react';

export default function Home() {
  return (
    <main style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1>AI-Powered Student Academic Advisor</h1>
      <p>
        Plan your courses, track degree progress, and get answers to academic questions
        grounded in curriculum rules.
      </p>
      <div style={{ marginTop: '1.5rem', padding: '1rem', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
        <h3>Subsystem Status</h3>
        <ul>
          <li><strong>Recommendation Engine:</strong> Ready (Deterministic, rules-based)</li>
          <li><strong>Progress Tracker:</strong> Ready (Enrollment source of truth)</li>
          <li><strong>Chat Layer:</strong> Ready (RAG + LangGraph, read-only DB role)</li>
        </ul>
      </div>
    </main>
  );
}
