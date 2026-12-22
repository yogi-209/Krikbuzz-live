import { useEffect, useState } from 'react';

export default function App() {
  const [status, setStatus] = useState('checking...');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) throw new Error('Request failed');
        return res.json();
      })
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('server not reachable'));
  }, []);

  return (
    <main>
      <h1>Krikbuzz Live</h1>
      <p role="status">Server: {status}</p>
    </main>
  );
}