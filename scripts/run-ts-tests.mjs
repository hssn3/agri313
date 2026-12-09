#!/usr/bin/env node
/**
 * scripts/run-ts-tests.mjs
 * اجرای درون‌پروسسی تمام تست‌های TypeScript با Node Test Runner و TypeScript Compiler API
 * بدون نیاز به spawn کردن esbuild یا پروسس‌های فرزند (سازگار ۱۰۰٪ با CloudLinux LVE)
 */
import fs from 'fs';
import path from 'path';
import { register } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

// ثبت هوک ESM Loader درون‌پروسسی برای تبدیل آنی فایل‌های .ts و .tsx
const loaderCode = `
import fs from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import ts from ${JSON.stringify(pathToFileURL(path.join(ROOT, 'node_modules/typescript/lib/typescript.js')).href)};

export async function resolve(specifier, context, nextResolve) {
  if ((specifier.startsWith('.') || specifier.startsWith('/')) && context.parentURL) {
    const parentPath = fileURLToPath(context.parentURL);
    const base = new URL(specifier, context.parentURL);
    const fsPath = fileURLToPath(base);
    const candidates = [
      fsPath,
      fsPath.replace(/\\.js$/, '.ts'),
      fsPath.replace(/\\.js$/, '.tsx'),
      fsPath + '.ts',
      fsPath + '.tsx',
    ];
    for (const c of candidates) {
      if (fs.existsSync(c) && fs.statSync(c).isFile()) {
        return { url: pathToFileURL(c).href, shortCircuit: true };
      }
    }
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.endsWith('.ts') || url.endsWith('.tsx')) {
    const filePath = fileURLToPath(url);
    const source = fs.readFileSync(filePath, 'utf8');
    const out = ts.transpileModule(source, {
      fileName: filePath,
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
        sourceMap: false,
      },
    });
    return {
      format: 'module',
      shortCircuit: true,
      source: out.outputText,
    };
  }
  return nextLoad(url, context);
}
`;

register(`data:text/javascript,${encodeURIComponent(loaderCode)}`);

const testFiles = process.argv.slice(2).length
  ? process.argv.slice(2)
  : [
      'tests/engine.test.ts',
      'tests/peighambari_book.test.ts',
      'tests/science.test.ts',
      'tests/tutor.test.ts',
    ];

for (const tf of testFiles) {
  const fullPath = path.resolve(ROOT, tf);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Test file not found: ${tf}`);
  }
  await import(pathToFileURL(fullPath).href);
}
