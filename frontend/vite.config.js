import { defineConfig } from 'vite';

// Sends data and photo requests to the backend started by Docker.
export default defineConfig({
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
      '/photos': 'http://localhost:8000'
    }
  }
});
