import { startServer } from './serve.mjs';

export default async function globalSetup() {
  const { server } = await startServer({ port: 4173, host: '127.0.0.1' });
  return () => new Promise(resolve => {
    server.closeAllConnections?.();
    server.close(() => resolve());
  });
}

