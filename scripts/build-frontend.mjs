#!/usr/bin/env node
/**
 * scripts/build-frontend.mjs
 * بیلد کامل فرانت‌اند React + TypeScript + TailwindCSS کاملاً درون‌پروسسی (Rollup + TS + PostCSS)
 * بدون نیاز به باینری چندنخی Go (esbuild) — سازگار ۱۰۰٪ با سقف NPROC هاست CloudLinux
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { rollup } from 'rollup';
import ts from 'typescript';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const ASSETS = path.join(DIST, 'assets');
const req = createRequire(import.meta.url);

process.env.NODE_ENV = 'production';

const rawBase = (process.env.VITE_BASE_PATH || process.env.BASE_PATH || '/agri/').trim();
const BASE_URL = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

function shortHash(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8);
}

function resolveFile(basePath) {
  const candidates = [
    basePath,
    basePath.replace(/\.js$/, '.ts'),
    basePath.replace(/\.js$/, '.tsx'),
    basePath.replace(/\.jsx$/, '.tsx'),
    `${basePath}.ts`,
    `${basePath}.tsx`,
    `${basePath}.js`,
    `${basePath}.jsx`,
    `${basePath}.mjs`,
    `${basePath}.cjs`,
    path.join(basePath, 'index.ts'),
    path.join(basePath, 'index.tsx'),
    path.join(basePath, 'index.js'),
    path.join(basePath, 'index.mjs'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  return null;
}

function resolvePackage(specifier, importer) {
  // React 18 production CJS direct mapping
  if (specifier === 'react') {
    return path.join(ROOT, 'node_modules/react/cjs/react.production.min.js');
  }
  if (specifier === 'react/jsx-runtime') {
    return path.join(ROOT, 'node_modules/react/cjs/react-jsx-runtime.production.min.js');
  }
  if (specifier === 'react-dom') {
    return path.join(ROOT, 'node_modules/react-dom/cjs/react-dom.production.min.js');
  }
  if (specifier === 'react-dom/client') {
    return path.join(ROOT, 'node_modules/react-dom/client.js');
  }
  if (specifier === 'scheduler') {
    return path.join(ROOT, 'node_modules/scheduler/cjs/scheduler.production.min.js');
  }

  const fromReq = importer ? createRequire(importer) : req;
  // بررسی وجود فیلد module در package.json برای بسته‌های ESM مثل recharts و d3-*
  try {
    const parts = specifier.split('/');
    const pkgName = specifier.startsWith('@') ? `${parts[0]}/${parts[1]}` : parts[0];
    const subpath = specifier.slice(pkgName.length);
    if (!subpath) {
      const pkgJsonPath = fromReq.resolve(`${pkgName}/package.json`);
      const pkgDir = path.dirname(pkgJsonPath);
      const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
      const esmEntry = pkg.module || pkg['jsnext:main'];
      if (typeof esmEntry === 'string') {
        const resolvedEsm = resolveFile(path.resolve(pkgDir, esmEntry));
        if (resolvedEsm) return resolvedEsm;
      }
    }
  } catch {
    // fallback to Node CJS resolution
  }

  return fromReq.resolve(specifier);
}

function isLikelyEsm(code, filePath) {
  if (filePath.endsWith('.mjs')) return true;
  if (filePath.endsWith('.cjs')) return false;
  const noBlockComments = code.replace(/\/\*[\s\S]*?\*\//g, '');
  return /^\s*(?:import|export)\s+(?:[\w*{]|\(|type\b|default\b|const\b|let\b|var\b|function\b|class\b)/m.test(noBlockComments);
}

function wrapCommonJs(code, filePath) {
  const reqSpecs = [];
  const replaced = code.replace(/\brequire\s*\(\s*(['"])([^'"]+)\1\s*\)/g, (_m, _q, spec) => {
    let idx = reqSpecs.indexOf(spec);
    if (idx === -1) {
      idx = reqSpecs.length;
      reqSpecs.push(spec);
    }
    return `__cjs_mod_${idx}`;
  });

  const imports = reqSpecs
    .map((spec, i) => `import * as __cjs_ns_${i} from ${JSON.stringify(spec)};\nconst __cjs_mod_${i} = (__cjs_ns_${i} && __cjs_ns_${i}.default !== undefined && Object.keys(__cjs_ns_${i}).length <= 2) ? __cjs_ns_${i}.default : __cjs_ns_${i};`)
    .join('\n');

  let namedKeys = [];
  try {
    const loaded = req(filePath);
    if (loaded && (typeof loaded === 'object' || typeof loaded === 'function')) {
      namedKeys = Object.keys(loaded).filter(
        (k) => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) && k !== 'default' && k !== '__esModule'
      );
    }
  } catch {
    // fallback regex extraction of exports.foo
    const mAll = code.matchAll(/\bexports\.([A-Za-z_$][A-Za-z0-9_$]*)\s*=/g);
    const set = new Set();
    for (const m of mAll) {
      if (m[1] !== 'default' && m[1] !== '__esModule') set.add(m[1]);
    }
    namedKeys = [...set];
  }

  const namedExports = namedKeys
    .map((k) => `export const ${k} = __cjs_exports.${k};`)
    .join('\n');

  return `${imports}
var module = { exports: {} };
var exports = module.exports;
var process = { env: { NODE_ENV: "production" } };
(function(module, exports) {
${replaced}
})(module, module.exports);
var __cjs_exports = module.exports;
var __cjs_default = (__cjs_exports && __cjs_exports.__esModule && __cjs_exports.default !== undefined) ? __cjs_exports.default : __cjs_exports;
export default __cjs_default;
${namedExports}
`;
}

const NODE_BUILTINS = new Set([
  'assert', 'buffer', 'child_process', 'cluster', 'console', 'constants', 'crypto',
  'dgram', 'dns', 'domain', 'events', 'fs', 'http', 'http2', 'https', 'inspector',
  'module', 'net', 'os', 'path', 'perf_hooks', 'process', 'punycode', 'querystring',
  'readline', 'repl', 'stream', 'string_decoder', 'sys', 'timers', 'tls', 'trace_events',
  'tty', 'url', 'util', 'v8', 'vm', 'wasi', 'worker_threads', 'zlib',
]);

function smartAgriBundlerPlugin() {
  return {
    name: 'smartagri-in-process-bundler',
    resolveId(source, importer) {
      if (source.endsWith('.css')) {
        return '\0virtual:empty-css';
      }
      const bare = source.startsWith('node:') ? source.slice(5) : source;
      if (NODE_BUILTINS.has(bare)) {
        return '\0virtual:empty-cjs';
      }
      if (source.startsWith('@/')) {
        return resolveFile(path.join(SRC, source.slice(2)));
      }
      if (source.startsWith('.') || path.isAbsolute(source)) {
        const base = importer && !importer.startsWith('\0')
          ? path.resolve(path.dirname(importer), source)
          : path.resolve(ROOT, source);
        return resolveFile(base);
      }
      try {
        return resolvePackage(source, importer && !importer.startsWith('\0') ? importer : undefined);
      } catch (err) {
        if (importer && importer.includes('node_modules')) {
          return '\0virtual:empty-cjs';
        }
        this.warn(`Could not resolve "${source}" from "${importer}": ${err.message}`);
        return null;
      }
    },
    load(id) {
      if (id === '\0virtual:empty-css') return 'export default "";';
      if (id === '\0virtual:empty-cjs') return 'export default {};';
      return null;
    },
    transform(code, id) {
      if (id.startsWith('\0')) return null;

      if (/\.(tsx?|mts)$/.test(id) && !id.includes('node_modules')) {
        const out = ts.transpileModule(code, {
          fileName: id,
          compilerOptions: {
            target: ts.ScriptTarget.ES2020,
            module: ts.ModuleKind.ESNext,
            jsx: ts.JsxEmit.ReactJSX,
            esModuleInterop: true,
            allowSyntheticDefaultImports: true,
            sourceMap: false,
          },
        });
        const injected = out.outputText
          .replace(/import\.meta\.env\.BASE_URL/g, JSON.stringify(BASE_URL))
          .replace(/import\.meta\.env/g, JSON.stringify({ BASE_URL, PROD: true, DEV: false, MODE: 'production' }));
        return { code: injected, map: null };
      }

      if (id.includes('node_modules')) {
        const cleanCode = code.replace(/process\.env\.NODE_ENV/g, '"production"');
        if (!isLikelyEsm(cleanCode, id)) {
          return { code: wrapCommonJs(cleanCode, id), map: null };
        }
        return { code: cleanCode, map: null };
      }

      return null;
    },
  };
}

async function main() {
  const t0 = Date.now();
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(ASSETS, { recursive: true });

  // 1) کامپایل TailwindCSS + PostCSS
  const cssSrcPath = path.join(SRC, 'index.css');
  const cssRaw = fs.readFileSync(cssSrcPath, 'utf8');
  const cssResult = await postcss([
    tailwindcss(path.join(ROOT, 'tailwind.config.js')),
    autoprefixer(),
  ]).process(cssRaw, { from: cssSrcPath });
  const cssHash = shortHash(cssResult.css);
  const cssFileName = `index-${cssHash}.css`;
  fs.writeFileSync(path.join(ASSETS, cssFileName), cssResult.css, 'utf8');

  // 2) باندلینگ کامل React + TypeScript با Rollup درون‌پروسسی
  const bundle = await rollup({
    input: path.join(SRC, 'main.tsx'),
    plugins: [smartAgriBundlerPlugin()],
    onwarn(warning, warn) {
      if (warning.code === 'CIRCULAR_DEPENDENCY' || warning.code === 'THIS_IS_UNDEFINED' || warning.code === 'MODULE_LEVEL_DIRECTIVE') {
        return;
      }
      warn(warning);
    },
  });

  const { output } = await bundle.generate({
    format: 'es',
    inlineDynamicImports: true,
    sourcemap: false,
  });
  await bundle.close();

  const mainChunk = output.find((o) => o.type === 'chunk');
  if (!mainChunk) throw new Error('Rollup produced no output chunk.');

  const jsHash = shortHash(mainChunk.code);
  const jsFileName = `index-${jsHash}.js`;
  fs.writeFileSync(path.join(ASSETS, jsFileName), mainChunk.code, 'utf8');

  // 3) تولید dist/index.html با مسیرهای دقیق BASE_URL
  const htmlRaw = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const htmlOut = htmlRaw
    .replace(/\s*<script type="module" src="\/src\/main\.tsx"><\/script>\s*/i, '\n')
    .replace(
      '</head>',
      `  <script type="module" crossorigin src="${BASE_URL}assets/${jsFileName}"></script>\n  <link rel="stylesheet" crossorigin href="${BASE_URL}assets/${cssFileName}">\n</head>`
    );
  fs.writeFileSync(path.join(DIST, 'index.html'), htmlOut, 'utf8');

  // کپی فایل‌های public در صورت وجود
  const pubDir = path.join(ROOT, 'public');
  if (fs.existsSync(pubDir)) {
    for (const entry of fs.readdirSync(pubDir)) {
      fs.cpSync(path.join(pubDir, entry), path.join(DIST, entry), { recursive: true });
    }
  }

  const jsKb = (Buffer.byteLength(mainChunk.code, 'utf8') / 1024).toFixed(2);
  const cssKb = (Buffer.byteLength(cssResult.css, 'utf8') / 1024).toFixed(2);
  console.log(`dist/assets/${cssFileName}  ${cssKb} kB`);
  console.log(`dist/assets/${jsFileName}   ${jsKb} kB`);
  console.log(`✓ built in ${((Date.now() - t0) / 1000).toFixed(2)}s (zero-fork in-process)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
