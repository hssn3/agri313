import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * کامپایل درون‌پروسسی TypeScript/TSX بدون نیاز به باینری چندنخی Go (esbuild)
 * جهت سازگاری ۱۰۰٪ با محدودیت NPROC هاست CloudLinux
 */
function inProcessTsPlugin() {
  return {
    name: 'in-process-ts',
    enforce: 'pre',
    transform(code, id) {
      const cleanId = id.split('?')[0];
      if (!/\.(tsx?|mts)$/.test(cleanId) || cleanId.includes('node_modules')) {
        return null;
      }
      const res = ts.transpileModule(code, {
        fileName: cleanId,
        compilerOptions: {
          target: ts.ScriptTarget.ES2020,
          module: ts.ModuleKind.ESNext,
          jsx: ts.JsxEmit.ReactJSX,
          esModuleInterop: true,
          allowSyntheticDefaultImports: true,
          sourceMap: false,
        },
      });
      return { code: res.outputText, map: null };
    },
  };
}

export default defineConfig(({ command }) => ({
  base: process.env.VITE_BASE_PATH || (command === 'serve' ? '/' : '/agri/'),
  esbuild: false,
  plugins: [inProcessTsPlugin(), react()],
  css: {
    postcss: {
      plugins: [tailwindcss(), autoprefixer()],
    },
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    minify: false,
    cssMinify: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          charts: ['recharts'],
        },
      },
    },
  },
}));
