#!/usr/bin/env node
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Matches top-level ES module import/export statements (single- or multi-line).
const IMPORT_RE = /^import\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]\s*(?:;|(?=\r?\n|$))/gm;
const REEXPORT_RE = /^export\s+\{[^}]*\}\s+from\s+['"]([^'"]+)['"]\s*(?:;|(?=\r?\n|$))/gm;
const EXPORT_LIST_RE = /^export\s+\{[^}]*\}\s*(?:;|(?=\r?\n|$))/gm;
const EXPORT_DECL_RE = /^export\s+(?=(?:async\s+)?function\b|const\b|let\b|var\b|class\b)/gm;

function assertSupportedSyntax(source, relPath) {
  if (/^import\s+\*\s+as\b/m.test(source)) {
    throw new Error(`Unsupported namespace import in ${relPath}`);
  }
  if (/^export\s+default\b/m.test(source)) {
    throw new Error(`Unsupported default export in ${relPath}`);
  }
  if (/<\/script/i.test(source)) {
    throw new Error(`Unsafe </script> sequence found in ${relPath}`);
  }
}

function collectDependencies(source, filePath, rootDir) {
  const deps = [];
  const dir = dirname(filePath);
  for (const re of [IMPORT_RE, REEXPORT_RE]) {
    re.lastIndex = 0;
    let match;
    while ((match = re.exec(source)) !== null) {
      const specifier = match[1];
      if (!specifier.startsWith('./') && !specifier.startsWith('../')) {
        throw new Error(`Non-relative import "${specifier}" in ${relative(rootDir, filePath)} is not supported in offline bundle`);
      }
      deps.push(resolve(dir, specifier));
    }
  }
  return deps;
}

function stripModuleSyntax(source) {
  return source
    .replace(IMPORT_RE, '')
    .replace(REEXPORT_RE, '')
    .replace(EXPORT_LIST_RE, '')
    .replace(EXPORT_DECL_RE, '')
    .trim();
}

function bundleModules(entryPath, rootDir = DEFAULT_ROOT) {
  const visited = new Set();
  const visiting = new Set();
  const ordered = [];

  function visit(filePath) {
    if (visited.has(filePath)) return;
    if (visiting.has(filePath)) {
      throw new Error(`Circular module dependency involving ${relative(rootDir, filePath)}`);
    }
    visiting.add(filePath);
    const source = readFileSync(filePath, 'utf8');
    const relPath = relative(rootDir, filePath).replaceAll('\\', '/');
    assertSupportedSyntax(source, relPath);
    for (const dep of collectDependencies(source, filePath, rootDir)) {
      visit(dep);
    }
    visiting.delete(filePath);
    visited.add(filePath);
    ordered.push({ relPath, body: stripModuleSyntax(source) });
  }

  visit(resolve(entryPath));

  const chunks = ordered.map(({ relPath, body }) => `// --- ${relPath} ---\n${body}`);
  const bundle = `(() => {\n'use strict';\n\n${chunks.join('\n\n')}\n})();`;
  return { bundle, modules: ordered.map(m => m.relPath) };
}

function buildHtml(rootDir = DEFAULT_ROOT) {
  const templatePath = resolve(rootDir, 'src/template.html');
  const cssPath = resolve(rootDir, 'src/styles/app.css');
  const entryPath = resolve(rootDir, 'src/ui/app.mjs');

  const template = readFileSync(templatePath, 'utf8');
  const css = readFileSync(cssPath, 'utf8').trimEnd();
  if (/<\/style/i.test(css)) {
    throw new Error('Unsafe </style> sequence found in src/styles/app.css');
  }
  if (!template.includes('/*__APP_CSS__*/') || !template.includes('/*__APP_JS__*/')) {
    throw new Error('src/template.html must contain /*__APP_CSS__*/ and /*__APP_JS__*/ placeholders');
  }

  const { bundle, modules } = bundleModules(entryPath, rootDir);
  const html = template
    .replace('/*__APP_CSS__*/', () => css)
    .replace('/*__APP_JS__*/', () => bundle);

  return { html, modules };
}

function stagePagesSite(outDir, rootDir = DEFAULT_ROOT) {
  const { html, modules } = buildHtml(rootDir);
  const absDir = resolve(rootDir, outDir);
  rmSync(absDir, { recursive: true, force: true });
  mkdirSync(absDir, { recursive: true });
  writeFileSync(join(absDir, 'index.html'), html, 'utf8');
  writeFileSync(join(absDir, '.nojekyll'), '', 'utf8');
  return { outDir: absDir, files: ['index.html', '.nojekyll'], bytes: Buffer.byteLength(html, 'utf8'), modules };
}

function main(argv = process.argv.slice(2)) {
  const checkMode = argv.includes('--check');
  const pagesFlag = argv.indexOf('--pages-dir');
  if (pagesFlag !== -1) {
    const targetDir = argv[pagesFlag + 1];
    if (!targetDir || targetDir.startsWith('-')) {
      console.error('Missing directory after --pages-dir');
      process.exitCode = 1;
      return;
    }
    const staged = stagePagesSite(targetDir, DEFAULT_ROOT);
    console.log(`Staged GitHub Pages site in ${relative(DEFAULT_ROOT, staged.outDir) || '.'} (${staged.files.join(', ')}, ${staged.bytes} bytes).`);
    return;
  }

  const outPath = resolve(DEFAULT_ROOT, 'index.html');
  const { html, modules } = buildHtml(DEFAULT_ROOT);

  if (checkMode) {
    let existing = '';
    try {
      existing = readFileSync(outPath, 'utf8');
    } catch {
      console.error('Bundle check failed: index.html does not exist. Run "npm run build".');
      process.exitCode = 1;
      return;
    }
    if (existing !== html) {
      console.error('Bundle check failed: index.html is out of date with src/. Run "npm run build".');
      process.exitCode = 1;
      return;
    }
    console.log(`Bundle parity OK (${modules.length} modules, ${Buffer.byteLength(html, 'utf8')} bytes).`);
    return;
  }

  writeFileSync(outPath, html, 'utf8');
  console.log(`Built index.html from ${modules.length} ES modules (${Buffer.byteLength(html, 'utf8')} bytes).`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}

export { buildHtml, bundleModules, stagePagesSite };
