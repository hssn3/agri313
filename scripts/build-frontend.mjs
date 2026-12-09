#!/usr/bin/env node
/**
 * scripts/build-frontend.mjs
 * بیلد کامل فرانت‌اند React + TypeScript + TailwindCSS کاملاً همزمان (Synchronous) و تک‌نخی
 * بدون نیاز به باینری چندنخی native — سازگار با Node 20+/22+ و هاست‌های اشتراکی CloudLinux
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const ASSETS = path.join(DIST, 'assets');
const req = createRequire(import.meta.url);

// بارگذاری .env محلی (در صورت وجود) بدون بازنویسی متغیرهای محیطی صریح
function loadLocalEnv() {
  const envFile = path.join(ROOT, '.env');
  if (!fs.existsSync(envFile)) return;
  const lines = fs.readFileSync(envFile, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (/^[A-Z0-9_]+$/i.test(key) && (process.env[key] === undefined || process.env[key] === '')) {
      process.env[key] = val;
    }
  }
}
loadLocalEnv();

process.env.NODE_ENV = 'production';

const ts = req('typescript');
const postcss = req('postcss');
const tailwindcss = req('tailwindcss');
const autoprefixer = req('autoprefixer');

const rawBase = (process.env.VITE_BASE_PATH || process.env.BASE_PATH || '/').trim();
const BASE_URL = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

function shortHash(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8);
}

function loadTailwindConfigSync() {
  const cfgPath = path.join(ROOT, 'tailwind.config.js');
  const raw = fs.readFileSync(cfgPath, 'utf8');
  const transpiled = ts.transpileModule(raw, {
    fileName: cfgPath.replace(/\.js$/, '.cts'),
    compilerOptions: {
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.CommonJS,
      allowJs: true,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  const fn = new Function('module', 'exports', 'require', '__filename', '__dirname', transpiled.outputText);
  fn(mod, mod.exports, createRequire(cfgPath), cfgPath, path.dirname(cfgPath));
  return mod.exports && mod.exports.default ? mod.exports.default : mod.exports;
}

function collectTailwindRawContent() {
  const entries = [];
  const htmlPath = fs.existsSync(path.join(ROOT, 'index.src.html'))
    ? path.join(ROOT, 'index.src.html')
    : path.join(ROOT, 'index.html');
  if (fs.existsSync(htmlPath)) {
    entries.push({ raw: fs.readFileSync(htmlPath, 'utf8'), extension: 'html' });
  }
  const exts = new Set(['.js', '.ts', '.jsx', '.tsx']);
  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, item.name);
      if (item.isDirectory()) {
        if (item.name !== 'node_modules' && !item.name.startsWith('.')) {
          walk(fullPath);
        }
      } else if (item.isFile()) {
        const ext = path.extname(item.name);
        if (exts.has(ext)) {
          entries.push({
            raw: fs.readFileSync(fullPath, 'utf8'),
            extension: ext.slice(1),
          });
        }
      }
    }
  }
  walk(SRC);
  return entries;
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

const NODE_BUILTINS = new Set([
  'assert', 'buffer', 'child_process', 'cluster', 'console', 'constants', 'crypto',
  'dgram', 'dns', 'domain', 'events', 'fs', 'http', 'http2', 'https', 'inspector',
  'module', 'net', 'os', 'path', 'perf_hooks', 'process', 'punycode', 'querystring',
  'readline', 'repl', 'stream', 'string_decoder', 'sys', 'timers', 'tls', 'trace_events',
  'tty', 'url', 'util', 'v8', 'vm', 'wasi', 'worker_threads', 'zlib',
]);

function resolvePackage(specifier, importer) {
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
  if (specifier === 'lucide-react') {
    const lucideCjs = path.join(ROOT, 'node_modules/lucide-react/dist/cjs/lucide-react.js');
    if (fs.existsSync(lucideCjs)) return lucideCjs;
  }

  const fromReq = importer ? createRequire(importer) : req;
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
    // fallback to standard CJS resolve
  }

  return fromReq.resolve(specifier);
}

function resolveModule(specifier, importer) {
  if (specifier.endsWith('.css')) {
    return '__VIRTUAL_EMPTY_CSS__';
  }
  const bare = specifier.startsWith('node:') ? specifier.slice(5) : specifier;
  if (NODE_BUILTINS.has(bare)) {
    return '__VIRTUAL_EMPTY_CJS__';
  }
  if (specifier.startsWith('@/')) {
    const resolved = resolveFile(path.join(SRC, specifier.slice(2)));
    if (!resolved) throw new Error(`Cannot resolve "${specifier}" from "${importer}"`);
    return resolved;
  }
  if (specifier.startsWith('.') || path.isAbsolute(specifier)) {
    const base = importer && !importer.startsWith('__VIRTUAL_')
      ? path.resolve(path.dirname(importer), specifier)
      : path.resolve(ROOT, specifier);
    const resolved = resolveFile(base);
    if (!resolved) throw new Error(`Cannot resolve "${specifier}" from "${importer}"`);
    return resolved;
  }
  try {
    return resolvePackage(specifier, importer && !importer.startsWith('__VIRTUAL_') ? importer : undefined);
  } catch (err) {
    if (importer && importer.includes('node_modules')) {
      return '__VIRTUAL_EMPTY_CJS__';
    }
    throw new Error(`Cannot resolve package "${specifier}" from "${importer}": ${err.message}`);
  }
}

function hasEsmSyntax(sf) {
  for (const st of sf.statements) {
    if (
      ts.isImportDeclaration(st) ||
      ts.isExportDeclaration(st) ||
      ts.isExportAssignment(st) ||
      (Array.isArray(st.modifiers) && st.modifiers.some((m) => m.kind === ts.SyntaxKind.ExportKeyword))
    ) {
      return true;
    }
  }
  return false;
}

function transpileAndRewriteRequires(filePath, getOrRegisterModule) {
  if (filePath === '__VIRTUAL_EMPTY_CSS__') {
    return 'module.exports = "";';
  }
  if (filePath === '__VIRTUAL_EMPTY_CJS__') {
    return 'module.exports = {};';
  }

  let code = fs.readFileSync(filePath, 'utf8');
  const isNodeModule = filePath.includes(`${path.sep}node_modules${path.sep}`);

  if (!isNodeModule && /\.(tsx?|jsx?|mts|cts)$/.test(filePath)) {
    const out = ts.transpileModule(code, {
      fileName: filePath,
      compilerOptions: {
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        sourceMap: false,
      },
    });
    code = out.outputText
      .replace(/import\.meta\.env\.BASE_URL/g, JSON.stringify(BASE_URL))
      .replace(/import\.meta\.env/g, JSON.stringify({ BASE_URL, PROD: true, DEV: false, MODE: 'production' }));
  } else if (isNodeModule) {
    code = code.replace(/process\.env\.NODE_ENV/g, '"production"');
    const preSf = ts.createSourceFile(filePath, code, ts.ScriptTarget.ES2020, false, ts.ScriptKind.JS);
    if (filePath.endsWith('.mjs') || hasEsmSyntax(preSf)) {
      const out = ts.transpileModule(code, {
        fileName: filePath.replace(/\.[cm]?js$/i, '.cts'),
        compilerOptions: {
          target: ts.ScriptTarget.ES2020,
          module: ts.ModuleKind.CommonJS,
          allowJs: true,
          esModuleInterop: true,
          allowSyntheticDefaultImports: true,
          sourceMap: false,
        },
      });
      code = out.outputText;
    }
  }

  const sf = ts.createSourceFile(filePath, code, ts.ScriptTarget.ES2020, false, ts.ScriptKind.JS);
  const edits = [];

  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'require' &&
      node.arguments.length >= 1 &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      const arg = node.arguments[0];
      const spec = arg.text;
      const targetPath = resolveModule(spec, filePath);
      const targetId = getOrRegisterModule(targetPath);
      edits.push({
        start: arg.getStart(sf),
        end: arg.getEnd(),
        replacement: String(targetId),
      });
    }
    ts.forEachChild(node, visit);
  }

  visit(sf);

  if (edits.length > 0) {
    edits.sort((a, b) => b.start - a.start);
    let out = code;
    for (const e of edits) {
      out = out.slice(0, e.start) + e.replacement + out.slice(e.end);
    }
    code = out;
  }

  return code;
}

function buildBundleSync(entryPath) {
  const pathToId = new Map();
  const queue = [];

  function getOrRegisterModule(modPath) {
    if (pathToId.has(modPath)) return pathToId.get(modPath);
    const id = queue.length;
    pathToId.set(modPath, id);
    queue.push(modPath);
    return id;
  }

  getOrRegisterModule(entryPath);

  const factories = [];
  for (let i = 0; i < queue.length; i++) {
    const modPath = queue[i];
    const body = transpileAndRewriteRequires(modPath, getOrRegisterModule);
    factories.push(`function(module, exports, require) {\n${body}\n}`);
  }

  return `(function(modules) {
  var cache = {};
  function require(id) {
    if (cache[id]) return cache[id].exports;
    var module = cache[id] = { id: id, exports: {} };
    modules[id](module, module.exports, require);
    return module.exports;
  }
  if (typeof window !== "undefined") {
    window.process = window.process || { env: { NODE_ENV: "production" }, browser: true, version: "" };
    window.global = window;
  }
  require(0);
})([
${factories.join(',\n')}
]);\n`;
}

export async function buildFrontend(opts = {}) {
  const t0 = Date.now();
  const rawBaseOpt = String(opts.baseUrl || process.env.VITE_BASE_PATH || process.env.BASE_PATH || '/').trim();
  const effectiveBaseUrl = rawBaseOpt.endsWith('/') ? rawBaseOpt : `${rawBaseOpt}/`;
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(ASSETS, { recursive: true });

  // 1) کامپایل کاملاً همزمان TailwindCSS + PostCSS
  const tailwindConfig = loadTailwindConfigSync();
  const cssSrcPath = path.join(SRC, 'index.css');
  const cssRaw = fs.readFileSync(cssSrcPath, 'utf8');
  const cssResult = await postcss([
    tailwindcss({ ...tailwindConfig, content: collectTailwindRawContent() }),
    autoprefixer(),
  ]).process(cssRaw, { from: cssSrcPath });
  const compiledCss = cssResult.css;
  const cssHash = shortHash(compiledCss);
  const cssFileName = `index-${cssHash}.css`;
  fs.writeFileSync(path.join(ASSETS, cssFileName), compiledCss, 'utf8');

  // 2) باندلینگ کاملاً همزمان React + TypeScript
  const bundledJs = buildBundleSync(path.join(SRC, 'main.tsx'));
  // اعتبارسنجی سینتکس نهایی باندل در V8 پیش از ذخیره
  new Function(bundledJs);
  const jsHash = shortHash(bundledJs);
  const jsFileName = `index-${jsHash}.js`;
  fs.writeFileSync(path.join(ASSETS, jsFileName), bundledJs, 'utf8');

  // 3) تولید dist/index.html با مسیرهای دقیق BASE_URL
  const htmlTemplatePath = fs.existsSync(path.join(ROOT, 'index.src.html'))
    ? path.join(ROOT, 'index.src.html')
    : path.join(ROOT, 'index.html');
  const htmlRaw = fs.readFileSync(htmlTemplatePath, 'utf8');
  const htmlOut = htmlRaw
    .replace(/\s*<script type="module" src="\/src\/main\.tsx"><\/script>\s*/i, '\n')
    .replace(
      '</head>',
      `  <script type="module" crossorigin src="${effectiveBaseUrl}assets/${jsFileName}"></script>\n  <link rel="stylesheet" crossorigin href="${effectiveBaseUrl}assets/${cssFileName}">\n</head>`
    );
  fs.writeFileSync(path.join(DIST, 'index.html'), htmlOut, 'utf8');

  // کپی فایل‌های public در صورت وجود
  const pubDir = path.join(ROOT, 'public');
  if (fs.existsSync(pubDir)) {
    for (const entry of fs.readdirSync(pubDir)) {
      fs.cpSync(path.join(pubDir, entry), path.join(DIST, entry), { recursive: true });
    }
  }

  const jsKb = (Buffer.byteLength(bundledJs, 'utf8') / 1024).toFixed(2);
  const cssKb = (Buffer.byteLength(compiledCss, 'utf8') / 1024).toFixed(2);
  const summary = [
    `dist/assets/${cssFileName}  ${cssKb} kB`,
    `dist/assets/${jsFileName}   ${jsKb} kB`,
    `✓ built in ${((Date.now() - t0) / 1000).toFixed(2)}s (zero-thread synchronous)`,
  ].join('\n');
  console.log(summary);
  return summary;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  buildFrontend().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
