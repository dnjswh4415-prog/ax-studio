import { defineConfig } from 'vite';

// 개발 주소: http://127.0.0.1:5173 (Spring Boot는 기존 8080 포트 유지)
export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: '127.0.0.1',
  },
});
