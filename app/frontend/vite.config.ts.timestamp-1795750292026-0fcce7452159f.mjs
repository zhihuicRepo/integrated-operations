// vite.config.ts
import { defineConfig } from "file:///Users/wisdom.chen/%E9%A1%B9%E7%9B%AE/toB%E8%BF%90%E7%BB%B4%E4%B8%80%E4%BD%93%E5%8C%96%E5%B9%B3%E5%8F%B0-project/app/frontend/node_modules/vite/dist/node/index.js";
import react from "file:///Users/wisdom.chen/%E9%A1%B9%E7%9B%AE/toB%E8%BF%90%E7%BB%B4%E4%B8%80%E4%BD%93%E5%8C%96%E5%B9%B3%E5%8F%B0-project/app/frontend/node_modules/@vitejs/plugin-react-swc/index.js";
import fs3 from "node:fs";
import path4 from "path";
import { viteSourceLocator } from "file:///Users/wisdom.chen/%E9%A1%B9%E7%9B%AE/toB%E8%BF%90%E7%BB%B4%E4%B8%80%E4%BD%93%E5%8C%96%E5%B9%B3%E5%8F%B0-project/app/frontend/node_modules/@metagptx/vite-plugin-source-locator/dist/index.mjs";
import { atoms } from "file:///Users/wisdom.chen/%E9%A1%B9%E7%9B%AE/toB%E8%BF%90%E7%BB%B4%E4%B8%80%E4%BD%93%E5%8C%96%E5%B9%B3%E5%8F%B0-project/app/frontend/node_modules/@metagptx/web-sdk/dist/plugins.js";
import { vitePrerenderPlugin } from "file:///Users/wisdom.chen/%E9%A1%B9%E7%9B%AE/toB%E8%BF%90%E7%BB%B4%E4%B8%80%E4%BD%93%E5%8C%96%E5%B9%B3%E5%8F%B0-project/app/frontend/node_modules/vite-prerender-plugin/src/index.js";
import Sitemap from "file:///Users/wisdom.chen/%E9%A1%B9%E7%9B%AE/toB%E8%BF%90%E7%BB%B4%E4%B8%80%E4%BD%93%E5%8C%96%E5%B9%B3%E5%8F%B0-project/app/frontend/node_modules/vite-plugin-sitemap/dist/index.js";

// prerender/blog-routes.js
import path2 from "node:path";

// prerender/utils.js
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
var __vite_injected_original_import_meta_url = "file:///Users/wisdom.chen/%E9%A1%B9%E7%9B%AE/toB%E8%BF%90%E7%BB%B4%E4%B8%80%E4%BD%93%E5%8C%96%E5%B9%B3%E5%8F%B0-project/app/frontend/prerender/utils.js";
var currentFile = fileURLToPath(__vite_injected_original_import_meta_url);
var __dirname2 = path.dirname(currentFile);
var projectRoot = path.resolve(__dirname2, "..");
var seoContentDir = path.resolve(projectRoot, "seo", "content");
function normalizeRouteFromMarkdown(relativePath) {
  const normalized = relativePath.replace(/\\/g, "/").replace(/\/index\.md$/, "").replace(/\.md$/, "");
  return normalized ? `/blog/${normalized}/` : "/blog/";
}
function collectMarkdownFiles(dir, bucket = []) {
  if (!fs.existsSync(dir)) {
    return bucket;
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectMarkdownFiles(fullPath, bucket);
      continue;
    }
    if (entry.isFile() && entry.name.endsWith(".md")) {
      bucket.push(fullPath);
    }
  }
  return bucket;
}

// prerender/blog-routes.js
function getBlogRoutes() {
  const files = collectMarkdownFiles(seoContentDir);
  const routes = new Set(files.length > 0 ? ["/blog/"] : []);
  for (const filePath of files) {
    const relativePath = path2.relative(seoContentDir, filePath);
    routes.add(normalizeRouteFromMarkdown(relativePath));
  }
  return Array.from(routes).sort();
}

// prerender/blog-sitemap.js
import fs2 from "node:fs";
import path3 from "node:path";
function collectMarkdownLastmod(dir) {
  const bucket = {};
  for (const fullPath of collectMarkdownFiles(dir)) {
    const relativePath = path3.relative(seoContentDir, fullPath);
    const route = normalizeRouteFromMarkdown(relativePath);
    bucket[route] = fs2.statSync(fullPath).mtime;
  }
  return bucket;
}
function getLatestContentMtime(lastmodMap) {
  const dates = Object.values(lastmodMap).filter((value) => value instanceof Date);
  if (dates.length === 0) {
    return void 0;
  }
  return new Date(Math.max(...dates.map((date) => date.getTime())));
}
function getSitemapLastmod() {
  const contentLastmod = collectMarkdownLastmod(seoContentDir);
  const latestContentMtime = getLatestContentMtime(contentLastmod);
  return {
    ...latestContentMtime ? { "/blog/": latestContentMtime } : {},
    ...contentLastmod
  };
}

// plugins/react-hmr-guard.ts
import ts from "file:///Users/wisdom.chen/%E9%A1%B9%E7%9B%AE/toB%E8%BF%90%E7%BB%B4%E4%B8%80%E4%BD%93%E5%8C%96%E5%B9%B3%E5%8F%B0-project/app/frontend/node_modules/typescript/lib/typescript.js";
import { normalizePath } from "file:///Users/wisdom.chen/%E9%A1%B9%E7%9B%AE/toB%E8%BF%90%E7%BB%B4%E4%B8%80%E4%BD%93%E5%8C%96%E5%B9%B3%E5%8F%B0-project/app/frontend/node_modules/vite/dist/node/index.js";
function identity(node) {
  if (ts.isIdentifier(node)) return node.text;
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isNonNullExpression(node)) {
    return identity(node.expression);
  }
  if (ts.isArrowFunction(node) || ts.isFunctionExpression(node) || ts.isFunctionDeclaration(node)) {
    return `function:${node.name?.text ?? ""}`;
  }
  if (ts.isClassDeclaration(node) || ts.isClassExpression(node)) {
    const bases = node.heritageClauses?.flatMap(
      (clause) => clause.types.map((type) => identity(type.expression))
    );
    return `class:${node.name?.text ?? ""}:${bases?.join(",") ?? ""}`;
  }
  if (ts.isPropertyAccessExpression(node))
    return `${identity(node.expression)}.${node.name.text}`;
  if (ts.isCallExpression(node)) {
    return `${identity(node.expression)}(${node.arguments.map(identity).join(",")})`;
  }
  if (ts.isObjectLiteralExpression(node)) {
    return `{${node.properties.map((property) => {
      if (ts.isPropertyAssignment(property))
        return `${property.name.getText()}:${identity(property.initializer)}`;
      if (ts.isShorthandPropertyAssignment(property))
        return property.name.text;
      if (ts.isSpreadAssignment(property))
        return `...${identity(property.expression)}`;
      return property.name?.getText() ?? "";
    }).sort().join(",")}}`;
  }
  return ts.SyntaxKind[node.kind];
}
function componentSignature(code, file) {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
  const entries = [];
  for (const statement of source.statements) {
    if (ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)) {
      const exported = statement.modifiers?.some(
        (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword
      );
      const defaultExport = statement.modifiers?.some(
        (modifier) => modifier.kind === ts.SyntaxKind.DefaultKeyword
      );
      if (defaultExport || /^[A-Z]/.test(statement.name?.text ?? "")) {
        entries.push(
          `${defaultExport ? "default" : exported ? "export" : "local"}:${identity(statement)}`
        );
      }
    } else if (ts.isVariableStatement(statement)) {
      const exported = statement.modifiers?.some(
        (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword
      );
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name) && /^[A-Z]/.test(declaration.name.text) && declaration.initializer) {
          entries.push(
            `${exported ? "export" : "local"}:${declaration.name.text}:${identity(declaration.initializer)}`
          );
        }
      }
    } else if (ts.isExportAssignment(statement)) {
      entries.push(`default:${identity(statement.expression)}`);
    } else if (ts.isExportDeclaration(statement) && !statement.isTypeOnly) {
      const clause = statement.exportClause;
      const names = clause && ts.isNamedExports(clause) ? clause.elements.filter((element) => !element.isTypeOnly).map(
        (element) => `${element.propertyName?.text ?? element.name.text}:${element.name.text}`
      ).sort().join(",") : clause?.getText() ?? "*";
      if (names)
        entries.push(
          `exports:${statement.moduleSpecifier?.getText() ?? ""}:${names}`
        );
    }
  }
  return JSON.stringify(entries.sort());
}
function reactHmrGuard() {
  const signatures = /* @__PURE__ */ new Map();
  const isSource = (id) => /\.[cm]?[jt]sx?$/.test(id) && !id.includes("/node_modules/") && !id.includes("\0");
  return {
    name: "react-hmr-guard",
    apply: "serve",
    enforce: "pre",
    transform(code, id, options) {
      const file = normalizePath(id);
      if (!options?.ssr && isSource(file) && !signatures.has(file)) {
        signatures.set(file, componentSignature(code, file));
      }
    },
    async handleHotUpdate({ file, read, modules, server, timestamp }) {
      const key = normalizePath(file);
      const previous = signatures.get(key);
      if (previous === void 0 || modules.length === 0) return;
      const next = componentSignature(await read(), key);
      signatures.set(key, next);
      if (previous === next) return;
      const invalidated = /* @__PURE__ */ new Set();
      for (const module of modules) {
        server.moduleGraph.invalidateModule(
          module,
          invalidated,
          timestamp,
          true
        );
      }
      server.ws.send({ type: "full-reload", path: "*" });
      return [];
    },
    watchChange(id, { event }) {
      if (event === "delete") signatures.delete(normalizePath(id));
    }
  };
}

// plugins/web-sdk-entity-update-guard.ts
import ts2 from "file:///Users/wisdom.chen/%E9%A1%B9%E7%9B%AE/toB%E8%BF%90%E7%BB%B4%E4%B8%80%E4%BD%93%E5%8C%96%E5%B9%B3%E5%8F%B0-project/app/frontend/node_modules/typescript/lib/typescript.js";
import { normalizePath as normalizePath2 } from "file:///Users/wisdom.chen/%E9%A1%B9%E7%9B%AE/toB%E8%BF%90%E7%BB%B4%E4%B8%80%E4%BD%93%E5%8C%96%E5%B9%B3%E5%8F%B0-project/app/frontend/node_modules/vite/dist/node/index.js";
var entityMethods = /* @__PURE__ */ new Set([
  "get",
  "create",
  "update",
  "delete",
  "query",
  "queryAll"
]);
var optionalParamsMethods = /* @__PURE__ */ new Set(["query", "queryAll"]);
var idPathMethods = /* @__PURE__ */ new Set(["get", "update", "delete"]);
var bareIdName = /^(?:id|.+Id|.+_id|.+ID)$/;
var scalarCoercions = /* @__PURE__ */ new Set(["String", "Number", "parseInt"]);
function unwrap(expression) {
  if (ts2.isParenthesizedExpression(expression) || ts2.isAsExpression(expression) || ts2.isTypeAssertionExpression(expression) || ts2.isSatisfiesExpression(expression) || ts2.isNonNullExpression(expression)) {
    return unwrap(expression.expression);
  }
  return expression;
}
function propertyNameText(name) {
  if (ts2.isIdentifier(name) || ts2.isStringLiteral(name) || ts2.isNumericLiteral(name))
    return name.text;
  if (!ts2.isComputedPropertyName(name)) return void 0;
  const expression = unwrap(name.expression);
  return ts2.isStringLiteral(expression) ? expression.text : void 0;
}
function isBareIdArgument(argument) {
  const expression = unwrap(argument);
  const name = ts2.isIdentifier(expression) ? expression.text : ts2.isPropertyAccessExpression(expression) ? expression.name.text : ts2.isElementAccessExpression(expression) && expression.argumentExpression && ts2.isStringLiteral(expression.argumentExpression) ? expression.argumentExpression.text : void 0;
  return name !== void 0 && bareIdName.test(name);
}
function isScalarIdCoercion(argument) {
  const expression = unwrap(argument);
  if (!ts2.isCallExpression(expression)) return false;
  const callee = unwrap(expression.expression);
  if (ts2.isIdentifier(callee)) return scalarCoercions.has(callee.text);
  return ts2.isPropertyAccessExpression(callee) && (callee.name.text === "toString" || callee.name.text === "parseInt");
}
function missingLiteralFields(method, argument) {
  const expression = unwrap(argument);
  if (!ts2.isObjectLiteralExpression(expression)) return void 0;
  const names = /* @__PURE__ */ new Set();
  for (const property of expression.properties) {
    if (ts2.isSpreadAssignment(property)) return void 0;
    if (!property.name) continue;
    const name = propertyNameText(property.name);
    if (name === void 0) return void 0;
    names.add(name);
  }
  if (method === "create") return names.has("data") ? void 0 : "data";
  if (method === "update") {
    const missing = ["id", "data"].filter((name) => !names.has(name));
    return missing.length ? missing.join(" and ") : void 0;
  }
  if (idPathMethods.has(method)) return names.has("id") ? void 0 : "id";
  return void 0;
}
function usesClientEntities(expression) {
  const current = unwrap(expression);
  if (ts2.isPropertyAccessExpression(current)) {
    if (current.name.text === "entities") {
      const owner = unwrap(current.expression);
      return ts2.isIdentifier(owner) && owner.text === "client" || ts2.isPropertyAccessExpression(owner) && owner.name.text === "client";
    }
    return usesClientEntities(current.expression);
  }
  if (ts2.isElementAccessExpression(current)) {
    return usesClientEntities(current.expression);
  }
  return false;
}
function webSdkEntityUpdateGuard(sourceRoot) {
  const prefix = `${normalizePath2(sourceRoot).replace(/\/$/, "")}/`;
  return {
    name: "web-sdk-entity-update-guard",
    enforce: "pre",
    transform(code, id) {
      const file = normalizePath2(id.split("?", 1)[0]);
      if (!file.startsWith(prefix) || !/\.[jt]sx?$/.test(file) || !code.includes("entities") || ![...entityMethods].some((method) => code.includes(method))) {
        return null;
      }
      const source = ts2.createSourceFile(
        file,
        code,
        ts2.ScriptTarget.Latest,
        true
      );
      const isNonObjectArgument = (argument, optional) => {
        const expression = unwrap(argument);
        return ts2.isStringLiteralLike(expression) || ts2.isTemplateExpression(expression) || ts2.isNumericLiteral(expression) || ts2.isBigIntLiteral(expression) || ts2.isPrefixUnaryExpression(expression) || ts2.isTypeOfExpression(expression) || ts2.isDeleteExpression(expression) || expression.kind === ts2.SyntaxKind.TrueKeyword || expression.kind === ts2.SyntaxKind.FalseKeyword || ts2.isArrayLiteralExpression(expression) || ts2.isArrowFunction(expression) || ts2.isFunctionExpression(expression) || !optional && (expression.kind === ts2.SyntaxKind.NullKeyword || ts2.isVoidExpression(expression) || ts2.isIdentifier(expression) && expression.text === "undefined");
      };
      const visit = (node) => {
        if (ts2.isCallExpression(node) && (ts2.isPropertyAccessExpression(node.expression) || ts2.isElementAccessExpression(node.expression)) && usesClientEntities(node.expression.expression)) {
          const method = ts2.isPropertyAccessExpression(node.expression) ? node.expression.name.text : ts2.isStringLiteral(node.expression.argumentExpression) ? node.expression.argumentExpression.text : "";
          const optional = optionalParamsMethods.has(method);
          const argument = node.arguments[0];
          const bareId = node.arguments.length === 1 && idPathMethods.has(method) && (isBareIdArgument(argument) || isScalarIdCoercion(argument));
          const missing = node.arguments.length === 1 ? missingLiteralFields(method, argument) : void 0;
          if (entityMethods.has(method) && (node.arguments.length > 1 || !optional && node.arguments.length === 0 || node.arguments.length === 1 && isNonObjectArgument(argument, optional) || bareId || missing !== void 0)) {
            const { line, character } = source.getLineAndCharacterOfPosition(
              node.getStart(source)
            );
            const example = method === "update" ? "{ id, data }" : method === "create" ? "{ data }" : optional ? "{ query, sort, limit, skip, fields }" : "{ id }";
            const reason = missing ? `the object literal must include ${missing}` : bareId ? "a bare or coerced id is read as the parameter object and produces an /undefined request" : "positional or scalar arguments do not match the SDK contract";
            throw new Error(
              `${file}:${line + 1}:${character + 1}: web-sdk entity ${method} requires ${method}(${example})${optional ? " or no argument" : ""}; ${reason}.`
            );
          }
        }
        ts2.forEachChild(node, visit);
      };
      visit(source);
      return null;
    }
  };
}

// plugins/overview-metadata.ts
import { parse } from "file:///Users/wisdom.chen/%E9%A1%B9%E7%9B%AE/toB%E8%BF%90%E7%BB%B4%E4%B8%80%E4%BD%93%E5%8C%96%E5%B9%B3%E5%8F%B0-project/app/frontend/node_modules/parse5/dist/index.js";
function escapeHtml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;").replace(/%/g, "&#37;");
}
function overviewHtmlPlaceholders() {
  return {
    name: "overview-html-placeholders",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        return html.replace(
          /%VITE_APP_(TITLE|DESCRIPTION|LOGO_URL)%/g,
          (_, key) => escapeHtml(process.env[`VITE_APP_${key}`] ?? "")
        );
      }
    }
  };
}
var fields = /* @__PURE__ */ new Set([
  "title",
  "description",
  "og:title",
  "og:description",
  "og:image",
  "twitter:title",
  "twitter:description",
  "twitter:image",
  "og:site_name",
  "og:image:alt"
]);
var repeatable = /* @__PURE__ */ new Set(["og:image", "twitter:image"]);
var marker = "data-mgx-overview";
function hasValue(value) {
  return /[^\u0009-\u000d\u001c-\u0020\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]/u.test(value);
}
function finalizeHeadMetadata(html) {
  const duplicates = [];
  const document = parse(html, { sourceCodeLocationInfo: true, onParseError(error) {
    if (error.code === "duplicate-attribute") duplicates.push(error.startOffset);
  } });
  const isElement = (node) => "tagName" in node;
  const root = document.childNodes.find((node) => isElement(node) && node.tagName === "html");
  const head = root && isElement(root) ? root.childNodes.find((node) => isElement(node) && node.tagName === "head") : void 0;
  if (!head || !isElement(head) || !head.sourceCodeLocation?.endTag) return html;
  const headStart = head.sourceCodeLocation.startOffset;
  const headEnd = head.sourceCodeLocation.endTag.startOffset;
  const groups = /* @__PURE__ */ new Map();
  let ambiguous = false;
  for (const element of head.childNodes.filter(isElement)) {
    if (!["title", "meta"].includes(element.tagName)) continue;
    const location = element.sourceCodeLocation;
    if (!location || location.startOffset < headStart || location.endOffset > headEnd) return html;
    const attrs = new Map(element.attrs.map(({ name, value }) => [name, value]));
    const isTitle = element.tagName === "title";
    const identities = ["name", "property"].filter((name) => attrs.has(name));
    if (!isTitle && identities.length > 1 || duplicates.some((offset) => offset >= location.startOffset && offset < (location.startTag?.endOffset ?? location.endOffset))) {
      ambiguous = true;
      continue;
    }
    const key = isTitle ? "title" : (attrs.get(identities[0]) ?? "").toLowerCase();
    if (!fields.has(key) || !isTitle && key === "title") continue;
    const nodes = groups.get(key) ?? [];
    nodes.push({
      start: location.startOffset,
      end: location.endOffset,
      managed: (attrs.get(marker) ?? "").toLowerCase() === key,
      value: isTitle ? element.childNodes.map((node) => "value" in node ? node.value : "").join("") : attrs.get("content") ?? "",
      prefix: attrs.has(marker + "-prefix")
    });
    groups.set(key, nodes);
  }
  const removals = [];
  for (const [key, nodes] of groups) {
    const page = nodes.filter((node) => !node.managed && hasValue(node.value));
    if (ambiguous) {
      if (page.length) removals.push(...nodes.filter((node) => node.managed));
      continue;
    }
    const managed = nodes.filter((node) => node.managed);
    const defaults = managed.filter((node) => hasValue(node.value));
    const fallback = defaults.find((node) => node.prefix) ?? defaults[0] ?? managed.find((node) => node.prefix) ?? managed[0];
    const keep = page.length ? repeatable.has(key) ? page : page.slice(0, 1) : fallback ? [fallback] : nodes.filter((node) => !node.managed);
    removals.push(...nodes.filter((node) => !keep.includes(node)));
  }
  for (const { start, end } of removals.sort((a, b) => b.start - a.start)) {
    html = html.slice(0, start) + html.slice(end);
  }
  return html;
}
function pageMetadata() {
  return {
    name: "page-metadata",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      for (const [fileName, asset] of Object.entries(bundle)) {
        if (fileName.endsWith(".html") && asset.type === "asset" && typeof asset.source === "string") {
          asset.source = finalizeHeadMetadata(asset.source);
        }
      }
    }
  };
}

// vite.config.ts
var __vite_injected_original_dirname = "/Users/wisdom.chen/\u9879\u76EE/toB\u8FD0\u7EF4\u4E00\u4F53\u5316\u5E73\u53F0-project/app/frontend";
process.env.VITE_APP_TITLE ??= process.env.OVERVIEW_TITLE ?? "shadcnui";
process.env.VITE_APP_DESCRIPTION ??= process.env.OVERVIEW_DESCRIPTION ?? "Atoms Generated Project";
process.env.VITE_APP_LOGO_URL ??= process.env.OVERVIEW_LOGO_URL ?? "https://public-frontend-cos.metadl.com/mgx/img/favicon_atoms.ico";
function ensureBuildOutDir() {
  let outDir = path4.resolve(__vite_injected_original_dirname, "dist");
  return {
    name: "ensure-build-out-dir",
    configResolved(config) {
      outDir = path4.resolve(config.root, config.build.outDir);
    },
    writeBundle() {
      fs3.mkdirSync(outDir, { recursive: true });
    }
  };
}
var vite_config_default = defineConfig(({ command }) => {
  const blogPrerenderRoutes = command === "build" ? getBlogRoutes() : [];
  return {
    plugins: [
      overviewHtmlPlaceholders(),
      viteSourceLocator({
        prefix: "mgx"
        // Prefix used to identify source locations; do not change.
      }),
      webSdkEntityUpdateGuard(path4.resolve(__vite_injected_original_dirname, "src")),
      reactHmrGuard(),
      react(),
      atoms(),
      ensureBuildOutDir(),
      Sitemap({
        hostname: "https://atoms.template.com",
        lastmod: getSitemapLastmod(),
        readable: true,
        generateRobotsTxt: true
      }),
      ...blogPrerenderRoutes.length > 0 ? vitePrerenderPlugin({
        renderTarget: "#root",
        prerenderScript: path4.resolve(__vite_injected_original_dirname, "prerender/index.js"),
        additionalPrerenderRoutes: blogPrerenderRoutes
      }) : [],
      pageMetadata()
    ],
    resolve: {
      alias: {
        "@": path4.resolve(__vite_injected_original_dirname, "./src")
      }
    },
    server: {
      host: "0.0.0.0",
      // Listen on all network interfaces.
      port: parseInt(process.env.VITE_PORT || "3000"),
      proxy: {
        "/api": {
          target: `http://localhost:${process.env.BACKEND_PORT || "8000"}`,
          changeOrigin: true
        }
      },
      watch: { usePolling: true, interval: 600 }
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            // Vendor chunks
            "react-vendor": ["react", "react-dom"],
            "router-vendor": ["react-router-dom"],
            "ui-vendor": [
              "@radix-ui/react-accordion",
              "@radix-ui/react-alert-dialog",
              "@radix-ui/react-aspect-ratio",
              "@radix-ui/react-avatar",
              "@radix-ui/react-checkbox",
              "@radix-ui/react-collapsible",
              "@radix-ui/react-context-menu",
              "@radix-ui/react-dialog",
              "@radix-ui/react-dropdown-menu",
              "@radix-ui/react-hover-card",
              "@radix-ui/react-label",
              "@radix-ui/react-menubar",
              "@radix-ui/react-navigation-menu",
              "@radix-ui/react-popover",
              "@radix-ui/react-progress",
              "@radix-ui/react-radio-group",
              "@radix-ui/react-scroll-area",
              "@radix-ui/react-select",
              "@radix-ui/react-separator",
              "@radix-ui/react-slider",
              "@radix-ui/react-slot",
              "@radix-ui/react-switch",
              "@radix-ui/react-tabs",
              "@radix-ui/react-toast",
              "@radix-ui/react-toggle",
              "@radix-ui/react-toggle-group",
              "@radix-ui/react-tooltip"
            ],
            "form-vendor": ["react-hook-form", "@hookform/resolvers", "zod"],
            "utils-vendor": [
              "axios",
              "clsx",
              "tailwind-merge",
              "class-variance-authority",
              "date-fns",
              "lucide-react"
            ],
            "query-vendor": ["@tanstack/react-query"]
          }
        }
      },
      chunkSizeWarningLimit: 1e3
    }
  };
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiLCAicHJlcmVuZGVyL2Jsb2ctcm91dGVzLmpzIiwgInByZXJlbmRlci91dGlscy5qcyIsICJwcmVyZW5kZXIvYmxvZy1zaXRlbWFwLmpzIiwgInBsdWdpbnMvcmVhY3QtaG1yLWd1YXJkLnRzIiwgInBsdWdpbnMvd2ViLXNkay1lbnRpdHktdXBkYXRlLWd1YXJkLnRzIiwgInBsdWdpbnMvb3ZlcnZpZXctbWV0YWRhdGEudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvVXNlcnMvd2lzZG9tLmNoZW4vXHU5ODc5XHU3NkVFL3RvQlx1OEZEMFx1N0VGNFx1NEUwMFx1NEY1M1x1NTMxNlx1NUU3M1x1NTNGMC1wcm9qZWN0L2FwcC9mcm9udGVuZFwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL1VzZXJzL3dpc2RvbS5jaGVuL1x1OTg3OVx1NzZFRS90b0JcdThGRDBcdTdFRjRcdTRFMDBcdTRGNTNcdTUzMTZcdTVFNzNcdTUzRjAtcHJvamVjdC9hcHAvZnJvbnRlbmQvdml0ZS5jb25maWcudHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL1VzZXJzL3dpc2RvbS5jaGVuLyVFOSVBMSVCOSVFNyU5QiVBRS90b0IlRTglQkYlOTAlRTclQkIlQjQlRTQlQjglODAlRTQlQkQlOTMlRTUlOEMlOTYlRTUlQjklQjMlRTUlOEYlQjAtcHJvamVjdC9hcHAvZnJvbnRlbmQvdml0ZS5jb25maWcudHNcIjtpbXBvcnQgeyBkZWZpbmVDb25maWcgfSBmcm9tICd2aXRlJztcbmltcG9ydCByZWFjdCBmcm9tICdAdml0ZWpzL3BsdWdpbi1yZWFjdC1zd2MnO1xuaW1wb3J0IGZzIGZyb20gJ25vZGU6ZnMnO1xuaW1wb3J0IHBhdGggZnJvbSAncGF0aCc7XG5pbXBvcnQgeyB2aXRlU291cmNlTG9jYXRvciB9IGZyb20gJ0BtZXRhZ3B0eC92aXRlLXBsdWdpbi1zb3VyY2UtbG9jYXRvcic7XG5pbXBvcnQgeyBhdG9tcyB9IGZyb20gJ0BtZXRhZ3B0eC93ZWItc2RrL3BsdWdpbnMnO1xuaW1wb3J0IHsgdml0ZVByZXJlbmRlclBsdWdpbiB9IGZyb20gJ3ZpdGUtcHJlcmVuZGVyLXBsdWdpbic7XG5pbXBvcnQgU2l0ZW1hcCBmcm9tICd2aXRlLXBsdWdpbi1zaXRlbWFwJztcbmltcG9ydCB7IGdldEJsb2dSb3V0ZXMgfSBmcm9tICcuL3ByZXJlbmRlci9ibG9nLXJvdXRlcy5qcyc7XG5pbXBvcnQgeyBnZXRTaXRlbWFwTGFzdG1vZCB9IGZyb20gJy4vcHJlcmVuZGVyL2Jsb2ctc2l0ZW1hcC5qcyc7XG5pbXBvcnQgeyByZWFjdEhtckd1YXJkIH0gZnJvbSAnLi9wbHVnaW5zL3JlYWN0LWhtci1ndWFyZCc7XG5pbXBvcnQgeyB3ZWJTZGtFbnRpdHlVcGRhdGVHdWFyZCB9IGZyb20gJy4vcGx1Z2lucy93ZWItc2RrLWVudGl0eS11cGRhdGUtZ3VhcmQnO1xuaW1wb3J0IHsgb3ZlcnZpZXdIdG1sUGxhY2Vob2xkZXJzLCBwYWdlTWV0YWRhdGEgfSBmcm9tICcuL3BsdWdpbnMvb3ZlcnZpZXctbWV0YWRhdGEnO1xuXG5wcm9jZXNzLmVudi5WSVRFX0FQUF9USVRMRSA/Pz0gcHJvY2Vzcy5lbnYuT1ZFUlZJRVdfVElUTEUgPz8gJ3NoYWRjbnVpJztcbnByb2Nlc3MuZW52LlZJVEVfQVBQX0RFU0NSSVBUSU9OID8/PSBwcm9jZXNzLmVudi5PVkVSVklFV19ERVNDUklQVElPTiA/PyAnQXRvbXMgR2VuZXJhdGVkIFByb2plY3QnO1xucHJvY2Vzcy5lbnYuVklURV9BUFBfTE9HT19VUkwgPz89IHByb2Nlc3MuZW52Lk9WRVJWSUVXX0xPR09fVVJMID8/ICdodHRwczovL3B1YmxpYy1mcm9udGVuZC1jb3MubWV0YWRsLmNvbS9tZ3gvaW1nL2Zhdmljb25fYXRvbXMuaWNvJztcblxuZnVuY3Rpb24gZW5zdXJlQnVpbGRPdXREaXIoKSB7XG4gIGxldCBvdXREaXIgPSBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAnZGlzdCcpO1xuXG4gIHJldHVybiB7XG4gICAgbmFtZTogJ2Vuc3VyZS1idWlsZC1vdXQtZGlyJyxcbiAgICBjb25maWdSZXNvbHZlZChjb25maWcpIHtcbiAgICAgIG91dERpciA9IHBhdGgucmVzb2x2ZShjb25maWcucm9vdCwgY29uZmlnLmJ1aWxkLm91dERpcik7XG4gICAgfSxcbiAgICB3cml0ZUJ1bmRsZSgpIHtcbiAgICAgIGZzLm1rZGlyU3luYyhvdXREaXIsIHsgcmVjdXJzaXZlOiB0cnVlIH0pO1xuICAgIH0sXG4gIH07XG59XG5cbi8vIGh0dHBzOi8vdml0ZWpzLmRldi9jb25maWcvXG5leHBvcnQgZGVmYXVsdCBkZWZpbmVDb25maWcoKHsgY29tbWFuZCB9KSA9PiB7XG4gIGNvbnN0IGJsb2dQcmVyZW5kZXJSb3V0ZXMgPSBjb21tYW5kID09PSAnYnVpbGQnID8gZ2V0QmxvZ1JvdXRlcygpIDogW107XG5cbiAgcmV0dXJuIHtcbiAgICBwbHVnaW5zOiBbXG4gICAgICBvdmVydmlld0h0bWxQbGFjZWhvbGRlcnMoKSxcbiAgICAgIHZpdGVTb3VyY2VMb2NhdG9yKHtcbiAgICAgICAgcHJlZml4OiAnbWd4JywgLy8gUHJlZml4IHVzZWQgdG8gaWRlbnRpZnkgc291cmNlIGxvY2F0aW9uczsgZG8gbm90IGNoYW5nZS5cbiAgICAgIH0pLFxuICAgICAgd2ViU2RrRW50aXR5VXBkYXRlR3VhcmQocGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgJ3NyYycpKSxcbiAgICAgIHJlYWN0SG1yR3VhcmQoKSxcbiAgICAgIHJlYWN0KCksXG4gICAgICBhdG9tcygpLFxuICAgICAgZW5zdXJlQnVpbGRPdXREaXIoKSxcbiAgICAgIFNpdGVtYXAoe1xuICAgICAgICBob3N0bmFtZTogJ2h0dHBzOi8vYXRvbXMudGVtcGxhdGUuY29tJyxcbiAgICAgICAgbGFzdG1vZDogZ2V0U2l0ZW1hcExhc3Rtb2QoKSxcbiAgICAgICAgcmVhZGFibGU6IHRydWUsXG4gICAgICAgIGdlbmVyYXRlUm9ib3RzVHh0OiB0cnVlLFxuICAgICAgfSksXG4gICAgICAuLi4oYmxvZ1ByZXJlbmRlclJvdXRlcy5sZW5ndGggPiAwXG4gICAgICAgID8gdml0ZVByZXJlbmRlclBsdWdpbih7XG4gICAgICAgICAgICByZW5kZXJUYXJnZXQ6ICcjcm9vdCcsXG4gICAgICAgICAgICBwcmVyZW5kZXJTY3JpcHQ6IHBhdGgucmVzb2x2ZShfX2Rpcm5hbWUsICdwcmVyZW5kZXIvaW5kZXguanMnKSxcbiAgICAgICAgICAgIGFkZGl0aW9uYWxQcmVyZW5kZXJSb3V0ZXM6IGJsb2dQcmVyZW5kZXJSb3V0ZXMsXG4gICAgICAgICAgfSlcbiAgICAgICAgOiBbXSksXG4gICAgICBwYWdlTWV0YWRhdGEoKSxcbiAgICBdLFxuICAgIHJlc29sdmU6IHtcbiAgICAgIGFsaWFzOiB7XG4gICAgICAgICdAJzogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgJy4vc3JjJyksXG4gICAgICB9LFxuICAgIH0sXG4gICAgc2VydmVyOiB7XG4gICAgICBob3N0OiAnMC4wLjAuMCcsIC8vIExpc3RlbiBvbiBhbGwgbmV0d29yayBpbnRlcmZhY2VzLlxuICAgICAgcG9ydDogcGFyc2VJbnQocHJvY2Vzcy5lbnYuVklURV9QT1JUIHx8ICczMDAwJyksXG4gICAgICBwcm94eToge1xuICAgICAgICAnL2FwaSc6IHtcbiAgICAgICAgICB0YXJnZXQ6IGBodHRwOi8vbG9jYWxob3N0OiR7cHJvY2Vzcy5lbnYuQkFDS0VORF9QT1JUIHx8ICc4MDAwJ31gLFxuICAgICAgICAgIGNoYW5nZU9yaWdpbjogdHJ1ZSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB3YXRjaDogeyB1c2VQb2xsaW5nOiB0cnVlLCBpbnRlcnZhbDogNjAwIH0sXG4gICAgfSxcbiAgICBidWlsZDoge1xuICAgICAgcm9sbHVwT3B0aW9uczoge1xuICAgICAgICBvdXRwdXQ6IHtcbiAgICAgICAgICBtYW51YWxDaHVua3M6IHtcbiAgICAgICAgICAgIC8vIFZlbmRvciBjaHVua3NcbiAgICAgICAgICAgICdyZWFjdC12ZW5kb3InOiBbJ3JlYWN0JywgJ3JlYWN0LWRvbSddLFxuICAgICAgICAgICAgJ3JvdXRlci12ZW5kb3InOiBbJ3JlYWN0LXJvdXRlci1kb20nXSxcbiAgICAgICAgICAgICd1aS12ZW5kb3InOiBbXG4gICAgICAgICAgICAgICdAcmFkaXgtdWkvcmVhY3QtYWNjb3JkaW9uJyxcbiAgICAgICAgICAgICAgJ0ByYWRpeC11aS9yZWFjdC1hbGVydC1kaWFsb2cnLFxuICAgICAgICAgICAgICAnQHJhZGl4LXVpL3JlYWN0LWFzcGVjdC1yYXRpbycsXG4gICAgICAgICAgICAgICdAcmFkaXgtdWkvcmVhY3QtYXZhdGFyJyxcbiAgICAgICAgICAgICAgJ0ByYWRpeC11aS9yZWFjdC1jaGVja2JveCcsXG4gICAgICAgICAgICAgICdAcmFkaXgtdWkvcmVhY3QtY29sbGFwc2libGUnLFxuICAgICAgICAgICAgICAnQHJhZGl4LXVpL3JlYWN0LWNvbnRleHQtbWVudScsXG4gICAgICAgICAgICAgICdAcmFkaXgtdWkvcmVhY3QtZGlhbG9nJyxcbiAgICAgICAgICAgICAgJ0ByYWRpeC11aS9yZWFjdC1kcm9wZG93bi1tZW51JyxcbiAgICAgICAgICAgICAgJ0ByYWRpeC11aS9yZWFjdC1ob3Zlci1jYXJkJyxcbiAgICAgICAgICAgICAgJ0ByYWRpeC11aS9yZWFjdC1sYWJlbCcsXG4gICAgICAgICAgICAgICdAcmFkaXgtdWkvcmVhY3QtbWVudWJhcicsXG4gICAgICAgICAgICAgICdAcmFkaXgtdWkvcmVhY3QtbmF2aWdhdGlvbi1tZW51JyxcbiAgICAgICAgICAgICAgJ0ByYWRpeC11aS9yZWFjdC1wb3BvdmVyJyxcbiAgICAgICAgICAgICAgJ0ByYWRpeC11aS9yZWFjdC1wcm9ncmVzcycsXG4gICAgICAgICAgICAgICdAcmFkaXgtdWkvcmVhY3QtcmFkaW8tZ3JvdXAnLFxuICAgICAgICAgICAgICAnQHJhZGl4LXVpL3JlYWN0LXNjcm9sbC1hcmVhJyxcbiAgICAgICAgICAgICAgJ0ByYWRpeC11aS9yZWFjdC1zZWxlY3QnLFxuICAgICAgICAgICAgICAnQHJhZGl4LXVpL3JlYWN0LXNlcGFyYXRvcicsXG4gICAgICAgICAgICAgICdAcmFkaXgtdWkvcmVhY3Qtc2xpZGVyJyxcbiAgICAgICAgICAgICAgJ0ByYWRpeC11aS9yZWFjdC1zbG90JyxcbiAgICAgICAgICAgICAgJ0ByYWRpeC11aS9yZWFjdC1zd2l0Y2gnLFxuICAgICAgICAgICAgICAnQHJhZGl4LXVpL3JlYWN0LXRhYnMnLFxuICAgICAgICAgICAgICAnQHJhZGl4LXVpL3JlYWN0LXRvYXN0JyxcbiAgICAgICAgICAgICAgJ0ByYWRpeC11aS9yZWFjdC10b2dnbGUnLFxuICAgICAgICAgICAgICAnQHJhZGl4LXVpL3JlYWN0LXRvZ2dsZS1ncm91cCcsXG4gICAgICAgICAgICAgICdAcmFkaXgtdWkvcmVhY3QtdG9vbHRpcCcsXG4gICAgICAgICAgICBdLFxuICAgICAgICAgICAgJ2Zvcm0tdmVuZG9yJzogWydyZWFjdC1ob29rLWZvcm0nLCAnQGhvb2tmb3JtL3Jlc29sdmVycycsICd6b2QnXSxcbiAgICAgICAgICAgICd1dGlscy12ZW5kb3InOiBbXG4gICAgICAgICAgICAgICdheGlvcycsXG4gICAgICAgICAgICAgICdjbHN4JyxcbiAgICAgICAgICAgICAgJ3RhaWx3aW5kLW1lcmdlJyxcbiAgICAgICAgICAgICAgJ2NsYXNzLXZhcmlhbmNlLWF1dGhvcml0eScsXG4gICAgICAgICAgICAgICdkYXRlLWZucycsXG4gICAgICAgICAgICAgICdsdWNpZGUtcmVhY3QnLFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgICdxdWVyeS12ZW5kb3InOiBbJ0B0YW5zdGFjay9yZWFjdC1xdWVyeSddLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAgY2h1bmtTaXplV2FybmluZ0xpbWl0OiAxMDAwLFxuICAgIH0sXG4gIH07XG59KTtcbiIsICJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiL1VzZXJzL3dpc2RvbS5jaGVuL1x1OTg3OVx1NzZFRS90b0JcdThGRDBcdTdFRjRcdTRFMDBcdTRGNTNcdTUzMTZcdTVFNzNcdTUzRjAtcHJvamVjdC9hcHAvZnJvbnRlbmQvcHJlcmVuZGVyXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvVXNlcnMvd2lzZG9tLmNoZW4vXHU5ODc5XHU3NkVFL3RvQlx1OEZEMFx1N0VGNFx1NEUwMFx1NEY1M1x1NTMxNlx1NUU3M1x1NTNGMC1wcm9qZWN0L2FwcC9mcm9udGVuZC9wcmVyZW5kZXIvYmxvZy1yb3V0ZXMuanNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL1VzZXJzL3dpc2RvbS5jaGVuLyVFOSVBMSVCOSVFNyU5QiVBRS90b0IlRTglQkYlOTAlRTclQkIlQjQlRTQlQjglODAlRTQlQkQlOTMlRTUlOEMlOTYlRTUlQjklQjMlRTUlOEYlQjAtcHJvamVjdC9hcHAvZnJvbnRlbmQvcHJlcmVuZGVyL2Jsb2ctcm91dGVzLmpzXCI7aW1wb3J0IHBhdGggZnJvbSAnbm9kZTpwYXRoJztcbmltcG9ydCB7IHNlb0NvbnRlbnREaXIsIG5vcm1hbGl6ZVJvdXRlRnJvbU1hcmtkb3duLCBjb2xsZWN0TWFya2Rvd25GaWxlcyB9IGZyb20gJy4vdXRpbHMuanMnO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0QmxvZ1JvdXRlcygpIHtcbiAgY29uc3QgZmlsZXMgPSBjb2xsZWN0TWFya2Rvd25GaWxlcyhzZW9Db250ZW50RGlyKTtcbiAgLy8gQSBmcmVzaCBwcm9qZWN0IGhhcyBubyBibG9nLiBPbmx5IGV4aXN0aW5nIGNvbnRlbnQgb3B0cyBpbnRvIGJsb2cgcmVuZGVyaW5nLlxuICBjb25zdCByb3V0ZXMgPSBuZXcgU2V0KGZpbGVzLmxlbmd0aCA+IDAgPyBbJy9ibG9nLyddIDogW10pO1xuXG4gIGZvciAoY29uc3QgZmlsZVBhdGggb2YgZmlsZXMpIHtcbiAgICBjb25zdCByZWxhdGl2ZVBhdGggPSBwYXRoLnJlbGF0aXZlKHNlb0NvbnRlbnREaXIsIGZpbGVQYXRoKTtcbiAgICByb3V0ZXMuYWRkKG5vcm1hbGl6ZVJvdXRlRnJvbU1hcmtkb3duKHJlbGF0aXZlUGF0aCkpO1xuICB9XG5cbiAgcmV0dXJuIEFycmF5LmZyb20ocm91dGVzKS5zb3J0KCk7XG59XG4iLCAiY29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2Rpcm5hbWUgPSBcIi9Vc2Vycy93aXNkb20uY2hlbi9cdTk4NzlcdTc2RUUvdG9CXHU4RkQwXHU3RUY0XHU0RTAwXHU0RjUzXHU1MzE2XHU1RTczXHU1M0YwLXByb2plY3QvYXBwL2Zyb250ZW5kL3ByZXJlbmRlclwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL1VzZXJzL3dpc2RvbS5jaGVuL1x1OTg3OVx1NzZFRS90b0JcdThGRDBcdTdFRjRcdTRFMDBcdTRGNTNcdTUzMTZcdTVFNzNcdTUzRjAtcHJvamVjdC9hcHAvZnJvbnRlbmQvcHJlcmVuZGVyL3V0aWxzLmpzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9Vc2Vycy93aXNkb20uY2hlbi8lRTklQTElQjklRTclOUIlQUUvdG9CJUU4JUJGJTkwJUU3JUJCJUI0JUU0JUI4JTgwJUU0JUJEJTkzJUU1JThDJTk2JUU1JUI5JUIzJUU1JThGJUIwLXByb2plY3QvYXBwL2Zyb250ZW5kL3ByZXJlbmRlci91dGlscy5qc1wiO2ltcG9ydCBmcyBmcm9tICdub2RlOmZzJztcbmltcG9ydCBwYXRoIGZyb20gJ25vZGU6cGF0aCc7XG5pbXBvcnQgeyBmaWxlVVJMVG9QYXRoIH0gZnJvbSAnbm9kZTp1cmwnO1xuXG5jb25zdCBjdXJyZW50RmlsZSA9IGZpbGVVUkxUb1BhdGgoaW1wb3J0Lm1ldGEudXJsKTtcbmNvbnN0IF9fZGlybmFtZSA9IHBhdGguZGlybmFtZShjdXJyZW50RmlsZSk7XG5jb25zdCBwcm9qZWN0Um9vdCA9IHBhdGgucmVzb2x2ZShfX2Rpcm5hbWUsICcuLicpO1xuXG5leHBvcnQgY29uc3Qgc2VvQ29udGVudERpciA9IHBhdGgucmVzb2x2ZShwcm9qZWN0Um9vdCwgJ3NlbycsICdjb250ZW50Jyk7XG5cbmV4cG9ydCBmdW5jdGlvbiBub3JtYWxpemVSb3V0ZUZyb21NYXJrZG93bihyZWxhdGl2ZVBhdGgpIHtcbiAgY29uc3Qgbm9ybWFsaXplZCA9IHJlbGF0aXZlUGF0aFxuICAgIC5yZXBsYWNlKC9cXFxcL2csICcvJylcbiAgICAucmVwbGFjZSgvXFwvaW5kZXhcXC5tZCQvLCAnJylcbiAgICAucmVwbGFjZSgvXFwubWQkLywgJycpO1xuXG4gIHJldHVybiBub3JtYWxpemVkID8gYC9ibG9nLyR7bm9ybWFsaXplZH0vYCA6ICcvYmxvZy8nO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29sbGVjdE1hcmtkb3duRmlsZXMoZGlyLCBidWNrZXQgPSBbXSkge1xuICBpZiAoIWZzLmV4aXN0c1N5bmMoZGlyKSkge1xuICAgIHJldHVybiBidWNrZXQ7XG4gIH1cblxuICBmb3IgKGNvbnN0IGVudHJ5IG9mIGZzLnJlYWRkaXJTeW5jKGRpciwgeyB3aXRoRmlsZVR5cGVzOiB0cnVlIH0pKSB7XG4gICAgaWYgKGVudHJ5Lm5hbWUuc3RhcnRzV2l0aCgnLicpKSB7XG4gICAgICBjb250aW51ZTtcbiAgICB9XG5cbiAgICBjb25zdCBmdWxsUGF0aCA9IHBhdGguam9pbihkaXIsIGVudHJ5Lm5hbWUpO1xuICAgIGlmIChlbnRyeS5pc0RpcmVjdG9yeSgpKSB7XG4gICAgICBjb2xsZWN0TWFya2Rvd25GaWxlcyhmdWxsUGF0aCwgYnVja2V0KTtcbiAgICAgIGNvbnRpbnVlO1xuICAgIH1cblxuICAgIGlmIChlbnRyeS5pc0ZpbGUoKSAmJiBlbnRyeS5uYW1lLmVuZHNXaXRoKCcubWQnKSkge1xuICAgICAgYnVja2V0LnB1c2goZnVsbFBhdGgpO1xuICAgIH1cbiAgfVxuXG4gIHJldHVybiBidWNrZXQ7XG59XG4iLCAiY29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2Rpcm5hbWUgPSBcIi9Vc2Vycy93aXNkb20uY2hlbi9cdTk4NzlcdTc2RUUvdG9CXHU4RkQwXHU3RUY0XHU0RTAwXHU0RjUzXHU1MzE2XHU1RTczXHU1M0YwLXByb2plY3QvYXBwL2Zyb250ZW5kL3ByZXJlbmRlclwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL1VzZXJzL3dpc2RvbS5jaGVuL1x1OTg3OVx1NzZFRS90b0JcdThGRDBcdTdFRjRcdTRFMDBcdTRGNTNcdTUzMTZcdTVFNzNcdTUzRjAtcHJvamVjdC9hcHAvZnJvbnRlbmQvcHJlcmVuZGVyL2Jsb2ctc2l0ZW1hcC5qc1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vVXNlcnMvd2lzZG9tLmNoZW4vJUU5JUExJUI5JUU3JTlCJUFFL3RvQiVFOCVCRiU5MCVFNyVCQiVCNCVFNCVCOCU4MCVFNCVCRCU5MyVFNSU4QyU5NiVFNSVCOSVCMyVFNSU4RiVCMC1wcm9qZWN0L2FwcC9mcm9udGVuZC9wcmVyZW5kZXIvYmxvZy1zaXRlbWFwLmpzXCI7aW1wb3J0IGZzIGZyb20gJ25vZGU6ZnMnO1xuaW1wb3J0IHBhdGggZnJvbSAnbm9kZTpwYXRoJztcbmltcG9ydCB7IHNlb0NvbnRlbnREaXIsIG5vcm1hbGl6ZVJvdXRlRnJvbU1hcmtkb3duLCBjb2xsZWN0TWFya2Rvd25GaWxlcyB9IGZyb20gJy4vdXRpbHMuanMnO1xuXG5mdW5jdGlvbiBjb2xsZWN0TWFya2Rvd25MYXN0bW9kKGRpcikge1xuICBjb25zdCBidWNrZXQgPSB7fTtcblxuICBmb3IgKGNvbnN0IGZ1bGxQYXRoIG9mIGNvbGxlY3RNYXJrZG93bkZpbGVzKGRpcikpIHtcbiAgICBjb25zdCByZWxhdGl2ZVBhdGggPSBwYXRoLnJlbGF0aXZlKHNlb0NvbnRlbnREaXIsIGZ1bGxQYXRoKTtcbiAgICBjb25zdCByb3V0ZSA9IG5vcm1hbGl6ZVJvdXRlRnJvbU1hcmtkb3duKHJlbGF0aXZlUGF0aCk7XG4gICAgYnVja2V0W3JvdXRlXSA9IGZzLnN0YXRTeW5jKGZ1bGxQYXRoKS5tdGltZTtcbiAgfVxuXG4gIHJldHVybiBidWNrZXQ7XG59XG5cbmZ1bmN0aW9uIGdldExhdGVzdENvbnRlbnRNdGltZShsYXN0bW9kTWFwKSB7XG4gIGNvbnN0IGRhdGVzID0gT2JqZWN0LnZhbHVlcyhsYXN0bW9kTWFwKS5maWx0ZXIoKHZhbHVlKSA9PiB2YWx1ZSBpbnN0YW5jZW9mIERhdGUpO1xuXG4gIGlmIChkYXRlcy5sZW5ndGggPT09IDApIHtcbiAgICByZXR1cm4gdW5kZWZpbmVkO1xuICB9XG5cbiAgcmV0dXJuIG5ldyBEYXRlKE1hdGgubWF4KC4uLmRhdGVzLm1hcCgoZGF0ZSkgPT4gZGF0ZS5nZXRUaW1lKCkpKSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRTaXRlbWFwTGFzdG1vZCgpIHtcbiAgY29uc3QgY29udGVudExhc3Rtb2QgPSBjb2xsZWN0TWFya2Rvd25MYXN0bW9kKHNlb0NvbnRlbnREaXIpO1xuICBjb25zdCBsYXRlc3RDb250ZW50TXRpbWUgPSBnZXRMYXRlc3RDb250ZW50TXRpbWUoY29udGVudExhc3Rtb2QpO1xuXG4gIHJldHVybiB7XG4gICAgLi4uKGxhdGVzdENvbnRlbnRNdGltZSA/IHsgJy9ibG9nLyc6IGxhdGVzdENvbnRlbnRNdGltZSB9IDoge30pLFxuICAgIC4uLmNvbnRlbnRMYXN0bW9kLFxuICB9O1xufVxuIiwgImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvVXNlcnMvd2lzZG9tLmNoZW4vXHU5ODc5XHU3NkVFL3RvQlx1OEZEMFx1N0VGNFx1NEUwMFx1NEY1M1x1NTMxNlx1NUU3M1x1NTNGMC1wcm9qZWN0L2FwcC9mcm9udGVuZC9wbHVnaW5zXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvVXNlcnMvd2lzZG9tLmNoZW4vXHU5ODc5XHU3NkVFL3RvQlx1OEZEMFx1N0VGNFx1NEUwMFx1NEY1M1x1NTMxNlx1NUU3M1x1NTNGMC1wcm9qZWN0L2FwcC9mcm9udGVuZC9wbHVnaW5zL3JlYWN0LWhtci1ndWFyZC50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vVXNlcnMvd2lzZG9tLmNoZW4vJUU5JUExJUI5JUU3JTlCJUFFL3RvQiVFOCVCRiU5MCVFNyVCQiVCNCVFNCVCOCU4MCVFNCVCRCU5MyVFNSU4QyU5NiVFNSVCOSVCMyVFNSU4RiVCMC1wcm9qZWN0L2FwcC9mcm9udGVuZC9wbHVnaW5zL3JlYWN0LWhtci1ndWFyZC50c1wiO2ltcG9ydCB0cyBmcm9tICd0eXBlc2NyaXB0JztcbmltcG9ydCB7IG5vcm1hbGl6ZVBhdGgsIHR5cGUgTW9kdWxlTm9kZSwgdHlwZSBQbHVnaW4gfSBmcm9tICd2aXRlJztcblxuLy8gQ29tcGFyZSBjb21wb25lbnQgaWRlbnRpdGllcywgZXhjbHVkaW5nIGJvZGllcywgcHJvcHMgYW5kIHR5cGUgYW5ub3RhdGlvbnMgc29cbi8vIG9yZGluYXJ5IGVkaXRzIHN0aWxsIHVzZSBSZWFjdCBGYXN0IFJlZnJlc2ggYW5kIHByZXNlcnZlIGNvbXBvbmVudCBzdGF0ZS5cbmZ1bmN0aW9uIGlkZW50aXR5KG5vZGU6IHRzLk5vZGUpOiBzdHJpbmcge1xuICBpZiAodHMuaXNJZGVudGlmaWVyKG5vZGUpKSByZXR1cm4gbm9kZS50ZXh0O1xuICBpZiAoXG4gICAgdHMuaXNQYXJlbnRoZXNpemVkRXhwcmVzc2lvbihub2RlKSB8fFxuICAgIHRzLmlzQXNFeHByZXNzaW9uKG5vZGUpIHx8XG4gICAgdHMuaXNTYXRpc2ZpZXNFeHByZXNzaW9uKG5vZGUpIHx8XG4gICAgdHMuaXNOb25OdWxsRXhwcmVzc2lvbihub2RlKVxuICApIHtcbiAgICByZXR1cm4gaWRlbnRpdHkobm9kZS5leHByZXNzaW9uKTtcbiAgfVxuICBpZiAoXG4gICAgdHMuaXNBcnJvd0Z1bmN0aW9uKG5vZGUpIHx8XG4gICAgdHMuaXNGdW5jdGlvbkV4cHJlc3Npb24obm9kZSkgfHxcbiAgICB0cy5pc0Z1bmN0aW9uRGVjbGFyYXRpb24obm9kZSlcbiAgKSB7XG4gICAgcmV0dXJuIGBmdW5jdGlvbjoke25vZGUubmFtZT8udGV4dCA/PyAnJ31gO1xuICB9XG4gIGlmICh0cy5pc0NsYXNzRGVjbGFyYXRpb24obm9kZSkgfHwgdHMuaXNDbGFzc0V4cHJlc3Npb24obm9kZSkpIHtcbiAgICBjb25zdCBiYXNlcyA9IG5vZGUuaGVyaXRhZ2VDbGF1c2VzPy5mbGF0TWFwKGNsYXVzZSA9PlxuICAgICAgY2xhdXNlLnR5cGVzLm1hcCh0eXBlID0+IGlkZW50aXR5KHR5cGUuZXhwcmVzc2lvbikpXG4gICAgKTtcbiAgICByZXR1cm4gYGNsYXNzOiR7bm9kZS5uYW1lPy50ZXh0ID8/ICcnfToke2Jhc2VzPy5qb2luKCcsJykgPz8gJyd9YDtcbiAgfVxuICBpZiAodHMuaXNQcm9wZXJ0eUFjY2Vzc0V4cHJlc3Npb24obm9kZSkpXG4gICAgcmV0dXJuIGAke2lkZW50aXR5KG5vZGUuZXhwcmVzc2lvbil9LiR7bm9kZS5uYW1lLnRleHR9YDtcbiAgaWYgKHRzLmlzQ2FsbEV4cHJlc3Npb24obm9kZSkpIHtcbiAgICByZXR1cm4gYCR7aWRlbnRpdHkobm9kZS5leHByZXNzaW9uKX0oJHtub2RlLmFyZ3VtZW50cy5tYXAoaWRlbnRpdHkpLmpvaW4oJywnKX0pYDtcbiAgfVxuICBpZiAodHMuaXNPYmplY3RMaXRlcmFsRXhwcmVzc2lvbihub2RlKSkge1xuICAgIHJldHVybiBgeyR7bm9kZS5wcm9wZXJ0aWVzXG4gICAgICAubWFwKHByb3BlcnR5ID0+IHtcbiAgICAgICAgaWYgKHRzLmlzUHJvcGVydHlBc3NpZ25tZW50KHByb3BlcnR5KSlcbiAgICAgICAgICByZXR1cm4gYCR7cHJvcGVydHkubmFtZS5nZXRUZXh0KCl9OiR7aWRlbnRpdHkocHJvcGVydHkuaW5pdGlhbGl6ZXIpfWA7XG4gICAgICAgIGlmICh0cy5pc1Nob3J0aGFuZFByb3BlcnR5QXNzaWdubWVudChwcm9wZXJ0eSkpXG4gICAgICAgICAgcmV0dXJuIHByb3BlcnR5Lm5hbWUudGV4dDtcbiAgICAgICAgaWYgKHRzLmlzU3ByZWFkQXNzaWdubWVudChwcm9wZXJ0eSkpXG4gICAgICAgICAgcmV0dXJuIGAuLi4ke2lkZW50aXR5KHByb3BlcnR5LmV4cHJlc3Npb24pfWA7XG4gICAgICAgIHJldHVybiBwcm9wZXJ0eS5uYW1lPy5nZXRUZXh0KCkgPz8gJyc7XG4gICAgICB9KVxuICAgICAgLnNvcnQoKVxuICAgICAgLmpvaW4oJywnKX19YDtcbiAgfVxuICByZXR1cm4gdHMuU3ludGF4S2luZFtub2RlLmtpbmRdO1xufVxuXG5mdW5jdGlvbiBjb21wb25lbnRTaWduYXR1cmUoY29kZTogc3RyaW5nLCBmaWxlOiBzdHJpbmcpOiBzdHJpbmcge1xuICBjb25zdCBzb3VyY2UgPSB0cy5jcmVhdGVTb3VyY2VGaWxlKGZpbGUsIGNvZGUsIHRzLlNjcmlwdFRhcmdldC5MYXRlc3QsIHRydWUpO1xuICBjb25zdCBlbnRyaWVzOiBzdHJpbmdbXSA9IFtdO1xuXG4gIGZvciAoY29uc3Qgc3RhdGVtZW50IG9mIHNvdXJjZS5zdGF0ZW1lbnRzKSB7XG4gICAgaWYgKFxuICAgICAgdHMuaXNGdW5jdGlvbkRlY2xhcmF0aW9uKHN0YXRlbWVudCkgfHxcbiAgICAgIHRzLmlzQ2xhc3NEZWNsYXJhdGlvbihzdGF0ZW1lbnQpXG4gICAgKSB7XG4gICAgICBjb25zdCBleHBvcnRlZCA9IHN0YXRlbWVudC5tb2RpZmllcnM/LnNvbWUoXG4gICAgICAgIG1vZGlmaWVyID0+IG1vZGlmaWVyLmtpbmQgPT09IHRzLlN5bnRheEtpbmQuRXhwb3J0S2V5d29yZFxuICAgICAgKTtcbiAgICAgIGNvbnN0IGRlZmF1bHRFeHBvcnQgPSBzdGF0ZW1lbnQubW9kaWZpZXJzPy5zb21lKFxuICAgICAgICBtb2RpZmllciA9PiBtb2RpZmllci5raW5kID09PSB0cy5TeW50YXhLaW5kLkRlZmF1bHRLZXl3b3JkXG4gICAgICApO1xuICAgICAgaWYgKGRlZmF1bHRFeHBvcnQgfHwgL15bQS1aXS8udGVzdChzdGF0ZW1lbnQubmFtZT8udGV4dCA/PyAnJykpIHtcbiAgICAgICAgZW50cmllcy5wdXNoKFxuICAgICAgICAgIGAke2RlZmF1bHRFeHBvcnQgPyAnZGVmYXVsdCcgOiBleHBvcnRlZCA/ICdleHBvcnQnIDogJ2xvY2FsJ306JHtpZGVudGl0eShzdGF0ZW1lbnQpfWBcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRzLmlzVmFyaWFibGVTdGF0ZW1lbnQoc3RhdGVtZW50KSkge1xuICAgICAgY29uc3QgZXhwb3J0ZWQgPSBzdGF0ZW1lbnQubW9kaWZpZXJzPy5zb21lKFxuICAgICAgICBtb2RpZmllciA9PiBtb2RpZmllci5raW5kID09PSB0cy5TeW50YXhLaW5kLkV4cG9ydEtleXdvcmRcbiAgICAgICk7XG4gICAgICBmb3IgKGNvbnN0IGRlY2xhcmF0aW9uIG9mIHN0YXRlbWVudC5kZWNsYXJhdGlvbkxpc3QuZGVjbGFyYXRpb25zKSB7XG4gICAgICAgIGlmIChcbiAgICAgICAgICB0cy5pc0lkZW50aWZpZXIoZGVjbGFyYXRpb24ubmFtZSkgJiZcbiAgICAgICAgICAvXltBLVpdLy50ZXN0KGRlY2xhcmF0aW9uLm5hbWUudGV4dCkgJiZcbiAgICAgICAgICBkZWNsYXJhdGlvbi5pbml0aWFsaXplclxuICAgICAgICApIHtcbiAgICAgICAgICBlbnRyaWVzLnB1c2goXG4gICAgICAgICAgICBgJHtleHBvcnRlZCA/ICdleHBvcnQnIDogJ2xvY2FsJ306JHtkZWNsYXJhdGlvbi5uYW1lLnRleHR9OiR7aWRlbnRpdHkoZGVjbGFyYXRpb24uaW5pdGlhbGl6ZXIpfWBcbiAgICAgICAgICApO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0cy5pc0V4cG9ydEFzc2lnbm1lbnQoc3RhdGVtZW50KSkge1xuICAgICAgZW50cmllcy5wdXNoKGBkZWZhdWx0OiR7aWRlbnRpdHkoc3RhdGVtZW50LmV4cHJlc3Npb24pfWApO1xuICAgIH0gZWxzZSBpZiAodHMuaXNFeHBvcnREZWNsYXJhdGlvbihzdGF0ZW1lbnQpICYmICFzdGF0ZW1lbnQuaXNUeXBlT25seSkge1xuICAgICAgY29uc3QgY2xhdXNlID0gc3RhdGVtZW50LmV4cG9ydENsYXVzZTtcbiAgICAgIGNvbnN0IG5hbWVzID1cbiAgICAgICAgY2xhdXNlICYmIHRzLmlzTmFtZWRFeHBvcnRzKGNsYXVzZSlcbiAgICAgICAgICA/IGNsYXVzZS5lbGVtZW50c1xuICAgICAgICAgICAgICAuZmlsdGVyKGVsZW1lbnQgPT4gIWVsZW1lbnQuaXNUeXBlT25seSlcbiAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICBlbGVtZW50ID0+XG4gICAgICAgICAgICAgICAgICBgJHtlbGVtZW50LnByb3BlcnR5TmFtZT8udGV4dCA/PyBlbGVtZW50Lm5hbWUudGV4dH06JHtlbGVtZW50Lm5hbWUudGV4dH1gXG4gICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgLnNvcnQoKVxuICAgICAgICAgICAgICAuam9pbignLCcpXG4gICAgICAgICAgOiAoY2xhdXNlPy5nZXRUZXh0KCkgPz8gJyonKTtcbiAgICAgIGlmIChuYW1lcylcbiAgICAgICAgZW50cmllcy5wdXNoKFxuICAgICAgICAgIGBleHBvcnRzOiR7c3RhdGVtZW50Lm1vZHVsZVNwZWNpZmllcj8uZ2V0VGV4dCgpID8/ICcnfToke25hbWVzfWBcbiAgICAgICAgKTtcbiAgICB9XG4gIH1cblxuICByZXR1cm4gSlNPTi5zdHJpbmdpZnkoZW50cmllcy5zb3J0KCkpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmVhY3RIbXJHdWFyZCgpOiBQbHVnaW4ge1xuICBjb25zdCBzaWduYXR1cmVzID0gbmV3IE1hcDxzdHJpbmcsIHN0cmluZz4oKTtcbiAgY29uc3QgaXNTb3VyY2UgPSAoaWQ6IHN0cmluZykgPT5cbiAgICAvXFwuW2NtXT9banRdc3g/JC8udGVzdChpZCkgJiZcbiAgICAhaWQuaW5jbHVkZXMoJy9ub2RlX21vZHVsZXMvJykgJiZcbiAgICAhaWQuaW5jbHVkZXMoJ1xcMCcpO1xuXG4gIHJldHVybiB7XG4gICAgbmFtZTogJ3JlYWN0LWhtci1ndWFyZCcsXG4gICAgYXBwbHk6ICdzZXJ2ZScsXG4gICAgZW5mb3JjZTogJ3ByZScsXG4gICAgdHJhbnNmb3JtKGNvZGUsIGlkLCBvcHRpb25zKSB7XG4gICAgICBjb25zdCBmaWxlID0gbm9ybWFsaXplUGF0aChpZCk7XG4gICAgICBpZiAoIW9wdGlvbnM/LnNzciAmJiBpc1NvdXJjZShmaWxlKSAmJiAhc2lnbmF0dXJlcy5oYXMoZmlsZSkpIHtcbiAgICAgICAgc2lnbmF0dXJlcy5zZXQoZmlsZSwgY29tcG9uZW50U2lnbmF0dXJlKGNvZGUsIGZpbGUpKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIGFzeW5jIGhhbmRsZUhvdFVwZGF0ZSh7IGZpbGUsIHJlYWQsIG1vZHVsZXMsIHNlcnZlciwgdGltZXN0YW1wIH0pIHtcbiAgICAgIGNvbnN0IGtleSA9IG5vcm1hbGl6ZVBhdGgoZmlsZSk7XG4gICAgICBjb25zdCBwcmV2aW91cyA9IHNpZ25hdHVyZXMuZ2V0KGtleSk7XG4gICAgICBpZiAocHJldmlvdXMgPT09IHVuZGVmaW5lZCB8fCBtb2R1bGVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgICBjb25zdCBuZXh0ID0gY29tcG9uZW50U2lnbmF0dXJlKGF3YWl0IHJlYWQoKSwga2V5KTtcbiAgICAgIHNpZ25hdHVyZXMuc2V0KGtleSwgbmV4dCk7XG4gICAgICBpZiAocHJldmlvdXMgPT09IG5leHQpIHJldHVybjtcblxuICAgICAgLy8gQSByZW5hbWVkL3JlcGxhY2VkIGNvbXBvbmVudCBjYW4gcmVtYWluIGEgc2VsZi1hY2NlcHRpbmcgcmVmcmVzaFxuICAgICAgLy8gYm91bmRhcnkgZXZlbiB0aG91Z2ggUmVhY3Qgc3RpbGwgcmVuZGVycyBpdHMgcHJldmlvdXMgZmFtaWx5LlxuICAgICAgY29uc3QgaW52YWxpZGF0ZWQgPSBuZXcgU2V0PE1vZHVsZU5vZGU+KCk7XG4gICAgICBmb3IgKGNvbnN0IG1vZHVsZSBvZiBtb2R1bGVzKSB7XG4gICAgICAgIHNlcnZlci5tb2R1bGVHcmFwaC5pbnZhbGlkYXRlTW9kdWxlKFxuICAgICAgICAgIG1vZHVsZSxcbiAgICAgICAgICBpbnZhbGlkYXRlZCxcbiAgICAgICAgICB0aW1lc3RhbXAsXG4gICAgICAgICAgdHJ1ZVxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgc2VydmVyLndzLnNlbmQoeyB0eXBlOiAnZnVsbC1yZWxvYWQnLCBwYXRoOiAnKicgfSk7XG4gICAgICByZXR1cm4gW107XG4gICAgfSxcbiAgICB3YXRjaENoYW5nZShpZCwgeyBldmVudCB9KSB7XG4gICAgICBpZiAoZXZlbnQgPT09ICdkZWxldGUnKSBzaWduYXR1cmVzLmRlbGV0ZShub3JtYWxpemVQYXRoKGlkKSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiL1VzZXJzL3dpc2RvbS5jaGVuL1x1OTg3OVx1NzZFRS90b0JcdThGRDBcdTdFRjRcdTRFMDBcdTRGNTNcdTUzMTZcdTVFNzNcdTUzRjAtcHJvamVjdC9hcHAvZnJvbnRlbmQvcGx1Z2luc1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL1VzZXJzL3dpc2RvbS5jaGVuL1x1OTg3OVx1NzZFRS90b0JcdThGRDBcdTdFRjRcdTRFMDBcdTRGNTNcdTUzMTZcdTVFNzNcdTUzRjAtcHJvamVjdC9hcHAvZnJvbnRlbmQvcGx1Z2lucy93ZWItc2RrLWVudGl0eS11cGRhdGUtZ3VhcmQudHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL1VzZXJzL3dpc2RvbS5jaGVuLyVFOSVBMSVCOSVFNyU5QiVBRS90b0IlRTglQkYlOTAlRTclQkIlQjQlRTQlQjglODAlRTQlQkQlOTMlRTUlOEMlOTYlRTUlQjklQjMlRTUlOEYlQjAtcHJvamVjdC9hcHAvZnJvbnRlbmQvcGx1Z2lucy93ZWItc2RrLWVudGl0eS11cGRhdGUtZ3VhcmQudHNcIjtpbXBvcnQgdHMgZnJvbSAndHlwZXNjcmlwdCc7XG5pbXBvcnQgeyBub3JtYWxpemVQYXRoLCB0eXBlIFBsdWdpbiB9IGZyb20gJ3ZpdGUnO1xuXG5jb25zdCBlbnRpdHlNZXRob2RzID0gbmV3IFNldChbXG4gICdnZXQnLFxuICAnY3JlYXRlJyxcbiAgJ3VwZGF0ZScsXG4gICdkZWxldGUnLFxuICAncXVlcnknLFxuICAncXVlcnlBbGwnLFxuXSk7XG5jb25zdCBvcHRpb25hbFBhcmFtc01ldGhvZHMgPSBuZXcgU2V0KFsncXVlcnknLCAncXVlcnlBbGwnXSk7XG5jb25zdCBpZFBhdGhNZXRob2RzID0gbmV3IFNldChbJ2dldCcsICd1cGRhdGUnLCAnZGVsZXRlJ10pO1xuLy8gTmFtZXMgdGhhdCBhcmUgYWxtb3N0IGFsd2F5cyBhIHNjYWxhciBpZC4gYHBhcmFtc2AgYW5kIGBob2xkZXIucGFyYW1zYCBkbyBub3QgbWF0Y2guXG5jb25zdCBiYXJlSWROYW1lID0gL14oPzppZHwuK0lkfC4rX2lkfC4rSUQpJC87XG5jb25zdCBzY2FsYXJDb2VyY2lvbnMgPSBuZXcgU2V0KFsnU3RyaW5nJywgJ051bWJlcicsICdwYXJzZUludCddKTtcblxuZnVuY3Rpb24gdW53cmFwKGV4cHJlc3Npb246IHRzLkV4cHJlc3Npb24pOiB0cy5FeHByZXNzaW9uIHtcbiAgaWYgKFxuICAgIHRzLmlzUGFyZW50aGVzaXplZEV4cHJlc3Npb24oZXhwcmVzc2lvbikgfHxcbiAgICB0cy5pc0FzRXhwcmVzc2lvbihleHByZXNzaW9uKSB8fFxuICAgIHRzLmlzVHlwZUFzc2VydGlvbkV4cHJlc3Npb24oZXhwcmVzc2lvbikgfHxcbiAgICB0cy5pc1NhdGlzZmllc0V4cHJlc3Npb24oZXhwcmVzc2lvbikgfHxcbiAgICB0cy5pc05vbk51bGxFeHByZXNzaW9uKGV4cHJlc3Npb24pXG4gICkge1xuICAgIHJldHVybiB1bndyYXAoZXhwcmVzc2lvbi5leHByZXNzaW9uKTtcbiAgfVxuICByZXR1cm4gZXhwcmVzc2lvbjtcbn1cblxuZnVuY3Rpb24gcHJvcGVydHlOYW1lVGV4dChuYW1lOiB0cy5Qcm9wZXJ0eU5hbWUpOiBzdHJpbmcgfCB1bmRlZmluZWQge1xuICBpZiAodHMuaXNJZGVudGlmaWVyKG5hbWUpIHx8IHRzLmlzU3RyaW5nTGl0ZXJhbChuYW1lKSB8fCB0cy5pc051bWVyaWNMaXRlcmFsKG5hbWUpKVxuICAgIHJldHVybiBuYW1lLnRleHQ7XG4gIGlmICghdHMuaXNDb21wdXRlZFByb3BlcnR5TmFtZShuYW1lKSkgcmV0dXJuIHVuZGVmaW5lZDtcbiAgY29uc3QgZXhwcmVzc2lvbiA9IHVud3JhcChuYW1lLmV4cHJlc3Npb24pO1xuICByZXR1cm4gdHMuaXNTdHJpbmdMaXRlcmFsKGV4cHJlc3Npb24pID8gZXhwcmVzc2lvbi50ZXh0IDogdW5kZWZpbmVkO1xufVxuXG5mdW5jdGlvbiBpc0JhcmVJZEFyZ3VtZW50KGFyZ3VtZW50OiB0cy5FeHByZXNzaW9uKTogYm9vbGVhbiB7XG4gIGNvbnN0IGV4cHJlc3Npb24gPSB1bndyYXAoYXJndW1lbnQpO1xuICBjb25zdCBuYW1lID0gdHMuaXNJZGVudGlmaWVyKGV4cHJlc3Npb24pXG4gICAgPyBleHByZXNzaW9uLnRleHRcbiAgICA6IHRzLmlzUHJvcGVydHlBY2Nlc3NFeHByZXNzaW9uKGV4cHJlc3Npb24pXG4gICAgICA/IGV4cHJlc3Npb24ubmFtZS50ZXh0XG4gICAgICA6IHRzLmlzRWxlbWVudEFjY2Vzc0V4cHJlc3Npb24oZXhwcmVzc2lvbikgJiZcbiAgICAgICAgICBleHByZXNzaW9uLmFyZ3VtZW50RXhwcmVzc2lvbiAmJlxuICAgICAgICAgIHRzLmlzU3RyaW5nTGl0ZXJhbChleHByZXNzaW9uLmFyZ3VtZW50RXhwcmVzc2lvbilcbiAgICAgICAgPyBleHByZXNzaW9uLmFyZ3VtZW50RXhwcmVzc2lvbi50ZXh0XG4gICAgICAgIDogdW5kZWZpbmVkO1xuICByZXR1cm4gbmFtZSAhPT0gdW5kZWZpbmVkICYmIGJhcmVJZE5hbWUudGVzdChuYW1lKTtcbn1cblxuZnVuY3Rpb24gaXNTY2FsYXJJZENvZXJjaW9uKGFyZ3VtZW50OiB0cy5FeHByZXNzaW9uKTogYm9vbGVhbiB7XG4gIGNvbnN0IGV4cHJlc3Npb24gPSB1bndyYXAoYXJndW1lbnQpO1xuICBpZiAoIXRzLmlzQ2FsbEV4cHJlc3Npb24oZXhwcmVzc2lvbikpIHJldHVybiBmYWxzZTtcbiAgY29uc3QgY2FsbGVlID0gdW53cmFwKGV4cHJlc3Npb24uZXhwcmVzc2lvbik7XG4gIGlmICh0cy5pc0lkZW50aWZpZXIoY2FsbGVlKSkgcmV0dXJuIHNjYWxhckNvZXJjaW9ucy5oYXMoY2FsbGVlLnRleHQpO1xuICByZXR1cm4gKFxuICAgIHRzLmlzUHJvcGVydHlBY2Nlc3NFeHByZXNzaW9uKGNhbGxlZSkgJiZcbiAgICAoY2FsbGVlLm5hbWUudGV4dCA9PT0gJ3RvU3RyaW5nJyB8fCBjYWxsZWUubmFtZS50ZXh0ID09PSAncGFyc2VJbnQnKVxuICApO1xufVxuXG5mdW5jdGlvbiBtaXNzaW5nTGl0ZXJhbEZpZWxkcyhcbiAgbWV0aG9kOiBzdHJpbmcsXG4gIGFyZ3VtZW50OiB0cy5FeHByZXNzaW9uXG4pOiBzdHJpbmcgfCB1bmRlZmluZWQge1xuICBjb25zdCBleHByZXNzaW9uID0gdW53cmFwKGFyZ3VtZW50KTtcbiAgaWYgKCF0cy5pc09iamVjdExpdGVyYWxFeHByZXNzaW9uKGV4cHJlc3Npb24pKSByZXR1cm4gdW5kZWZpbmVkO1xuICBjb25zdCBuYW1lcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBmb3IgKGNvbnN0IHByb3BlcnR5IG9mIGV4cHJlc3Npb24ucHJvcGVydGllcykge1xuICAgIGlmICh0cy5pc1NwcmVhZEFzc2lnbm1lbnQocHJvcGVydHkpKSByZXR1cm4gdW5kZWZpbmVkO1xuICAgIGlmICghcHJvcGVydHkubmFtZSkgY29udGludWU7XG4gICAgY29uc3QgbmFtZSA9IHByb3BlcnR5TmFtZVRleHQocHJvcGVydHkubmFtZSk7XG4gICAgaWYgKG5hbWUgPT09IHVuZGVmaW5lZCkgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICBuYW1lcy5hZGQobmFtZSk7XG4gIH1cbiAgaWYgKG1ldGhvZCA9PT0gJ2NyZWF0ZScpIHJldHVybiBuYW1lcy5oYXMoJ2RhdGEnKSA/IHVuZGVmaW5lZCA6ICdkYXRhJztcbiAgaWYgKG1ldGhvZCA9PT0gJ3VwZGF0ZScpIHtcbiAgICBjb25zdCBtaXNzaW5nID0gWydpZCcsICdkYXRhJ10uZmlsdGVyKG5hbWUgPT4gIW5hbWVzLmhhcyhuYW1lKSk7XG4gICAgcmV0dXJuIG1pc3NpbmcubGVuZ3RoID8gbWlzc2luZy5qb2luKCcgYW5kICcpIDogdW5kZWZpbmVkO1xuICB9XG4gIGlmIChpZFBhdGhNZXRob2RzLmhhcyhtZXRob2QpKSByZXR1cm4gbmFtZXMuaGFzKCdpZCcpID8gdW5kZWZpbmVkIDogJ2lkJztcbiAgcmV0dXJuIHVuZGVmaW5lZDtcbn1cblxuZnVuY3Rpb24gdXNlc0NsaWVudEVudGl0aWVzKGV4cHJlc3Npb246IHRzLkV4cHJlc3Npb24pOiBib29sZWFuIHtcbiAgY29uc3QgY3VycmVudCA9IHVud3JhcChleHByZXNzaW9uKTtcbiAgaWYgKHRzLmlzUHJvcGVydHlBY2Nlc3NFeHByZXNzaW9uKGN1cnJlbnQpKSB7XG4gICAgaWYgKGN1cnJlbnQubmFtZS50ZXh0ID09PSAnZW50aXRpZXMnKSB7XG4gICAgICBjb25zdCBvd25lciA9IHVud3JhcChjdXJyZW50LmV4cHJlc3Npb24pO1xuICAgICAgcmV0dXJuIChcbiAgICAgICAgKHRzLmlzSWRlbnRpZmllcihvd25lcikgJiYgb3duZXIudGV4dCA9PT0gJ2NsaWVudCcpIHx8XG4gICAgICAgICh0cy5pc1Byb3BlcnR5QWNjZXNzRXhwcmVzc2lvbihvd25lcikgJiYgb3duZXIubmFtZS50ZXh0ID09PSAnY2xpZW50JylcbiAgICAgICk7XG4gICAgfVxuICAgIHJldHVybiB1c2VzQ2xpZW50RW50aXRpZXMoY3VycmVudC5leHByZXNzaW9uKTtcbiAgfVxuICBpZiAodHMuaXNFbGVtZW50QWNjZXNzRXhwcmVzc2lvbihjdXJyZW50KSkge1xuICAgIHJldHVybiB1c2VzQ2xpZW50RW50aXRpZXMoY3VycmVudC5leHByZXNzaW9uKTtcbiAgfVxuICByZXR1cm4gZmFsc2U7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB3ZWJTZGtFbnRpdHlVcGRhdGVHdWFyZChzb3VyY2VSb290OiBzdHJpbmcpOiBQbHVnaW4ge1xuICBjb25zdCBwcmVmaXggPSBgJHtub3JtYWxpemVQYXRoKHNvdXJjZVJvb3QpLnJlcGxhY2UoL1xcLyQvLCAnJyl9L2A7XG5cbiAgcmV0dXJuIHtcbiAgICBuYW1lOiAnd2ViLXNkay1lbnRpdHktdXBkYXRlLWd1YXJkJyxcbiAgICBlbmZvcmNlOiAncHJlJyxcbiAgICB0cmFuc2Zvcm0oY29kZSwgaWQpIHtcbiAgICAgIGNvbnN0IGZpbGUgPSBub3JtYWxpemVQYXRoKGlkLnNwbGl0KCc/JywgMSlbMF0pO1xuICAgICAgaWYgKFxuICAgICAgICAhZmlsZS5zdGFydHNXaXRoKHByZWZpeCkgfHxcbiAgICAgICAgIS9cXC5banRdc3g/JC8udGVzdChmaWxlKSB8fFxuICAgICAgICAhY29kZS5pbmNsdWRlcygnZW50aXRpZXMnKSB8fFxuICAgICAgICAhWy4uLmVudGl0eU1ldGhvZHNdLnNvbWUobWV0aG9kID0+IGNvZGUuaW5jbHVkZXMobWV0aG9kKSlcbiAgICAgICkge1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH1cblxuICAgICAgY29uc3Qgc291cmNlID0gdHMuY3JlYXRlU291cmNlRmlsZShcbiAgICAgICAgZmlsZSxcbiAgICAgICAgY29kZSxcbiAgICAgICAgdHMuU2NyaXB0VGFyZ2V0LkxhdGVzdCxcbiAgICAgICAgdHJ1ZVxuICAgICAgKTtcbiAgICAgIGNvbnN0IGlzTm9uT2JqZWN0QXJndW1lbnQgPSAoXG4gICAgICAgIGFyZ3VtZW50OiB0cy5FeHByZXNzaW9uLFxuICAgICAgICBvcHRpb25hbDogYm9vbGVhblxuICAgICAgKTogYm9vbGVhbiA9PiB7XG4gICAgICAgIGNvbnN0IGV4cHJlc3Npb24gPSB1bndyYXAoYXJndW1lbnQpO1xuICAgICAgICByZXR1cm4gKFxuICAgICAgICAgIHRzLmlzU3RyaW5nTGl0ZXJhbExpa2UoZXhwcmVzc2lvbikgfHxcbiAgICAgICAgICB0cy5pc1RlbXBsYXRlRXhwcmVzc2lvbihleHByZXNzaW9uKSB8fFxuICAgICAgICAgIHRzLmlzTnVtZXJpY0xpdGVyYWwoZXhwcmVzc2lvbikgfHxcbiAgICAgICAgICB0cy5pc0JpZ0ludExpdGVyYWwoZXhwcmVzc2lvbikgfHxcbiAgICAgICAgICB0cy5pc1ByZWZpeFVuYXJ5RXhwcmVzc2lvbihleHByZXNzaW9uKSB8fFxuICAgICAgICAgIHRzLmlzVHlwZU9mRXhwcmVzc2lvbihleHByZXNzaW9uKSB8fFxuICAgICAgICAgIHRzLmlzRGVsZXRlRXhwcmVzc2lvbihleHByZXNzaW9uKSB8fFxuICAgICAgICAgIGV4cHJlc3Npb24ua2luZCA9PT0gdHMuU3ludGF4S2luZC5UcnVlS2V5d29yZCB8fFxuICAgICAgICAgIGV4cHJlc3Npb24ua2luZCA9PT0gdHMuU3ludGF4S2luZC5GYWxzZUtleXdvcmQgfHxcbiAgICAgICAgICB0cy5pc0FycmF5TGl0ZXJhbEV4cHJlc3Npb24oZXhwcmVzc2lvbikgfHxcbiAgICAgICAgICB0cy5pc0Fycm93RnVuY3Rpb24oZXhwcmVzc2lvbikgfHxcbiAgICAgICAgICB0cy5pc0Z1bmN0aW9uRXhwcmVzc2lvbihleHByZXNzaW9uKSB8fFxuICAgICAgICAgICghb3B0aW9uYWwgJiZcbiAgICAgICAgICAgIChleHByZXNzaW9uLmtpbmQgPT09IHRzLlN5bnRheEtpbmQuTnVsbEtleXdvcmQgfHxcbiAgICAgICAgICAgICAgdHMuaXNWb2lkRXhwcmVzc2lvbihleHByZXNzaW9uKSB8fFxuICAgICAgICAgICAgICAodHMuaXNJZGVudGlmaWVyKGV4cHJlc3Npb24pICYmIGV4cHJlc3Npb24udGV4dCA9PT0gJ3VuZGVmaW5lZCcpKSlcbiAgICAgICAgKTtcbiAgICAgIH07XG4gICAgICBjb25zdCB2aXNpdCA9IChub2RlOiB0cy5Ob2RlKTogdm9pZCA9PiB7XG4gICAgICAgIGlmIChcbiAgICAgICAgICB0cy5pc0NhbGxFeHByZXNzaW9uKG5vZGUpICYmXG4gICAgICAgICAgKHRzLmlzUHJvcGVydHlBY2Nlc3NFeHByZXNzaW9uKG5vZGUuZXhwcmVzc2lvbikgfHxcbiAgICAgICAgICAgIHRzLmlzRWxlbWVudEFjY2Vzc0V4cHJlc3Npb24obm9kZS5leHByZXNzaW9uKSkgJiZcbiAgICAgICAgICB1c2VzQ2xpZW50RW50aXRpZXMobm9kZS5leHByZXNzaW9uLmV4cHJlc3Npb24pXG4gICAgICAgICkge1xuICAgICAgICAgIGNvbnN0IG1ldGhvZCA9IHRzLmlzUHJvcGVydHlBY2Nlc3NFeHByZXNzaW9uKG5vZGUuZXhwcmVzc2lvbilcbiAgICAgICAgICAgID8gbm9kZS5leHByZXNzaW9uLm5hbWUudGV4dFxuICAgICAgICAgICAgOiB0cy5pc1N0cmluZ0xpdGVyYWwobm9kZS5leHByZXNzaW9uLmFyZ3VtZW50RXhwcmVzc2lvbilcbiAgICAgICAgICAgICAgPyBub2RlLmV4cHJlc3Npb24uYXJndW1lbnRFeHByZXNzaW9uLnRleHRcbiAgICAgICAgICAgICAgOiAnJztcbiAgICAgICAgICBjb25zdCBvcHRpb25hbCA9IG9wdGlvbmFsUGFyYW1zTWV0aG9kcy5oYXMobWV0aG9kKTtcbiAgICAgICAgICBjb25zdCBhcmd1bWVudCA9IG5vZGUuYXJndW1lbnRzWzBdO1xuICAgICAgICAgIGNvbnN0IGJhcmVJZCA9XG4gICAgICAgICAgICBub2RlLmFyZ3VtZW50cy5sZW5ndGggPT09IDEgJiZcbiAgICAgICAgICAgIGlkUGF0aE1ldGhvZHMuaGFzKG1ldGhvZCkgJiZcbiAgICAgICAgICAgIChpc0JhcmVJZEFyZ3VtZW50KGFyZ3VtZW50KSB8fCBpc1NjYWxhcklkQ29lcmNpb24oYXJndW1lbnQpKTtcbiAgICAgICAgICBjb25zdCBtaXNzaW5nID1cbiAgICAgICAgICAgIG5vZGUuYXJndW1lbnRzLmxlbmd0aCA9PT0gMVxuICAgICAgICAgICAgICA/IG1pc3NpbmdMaXRlcmFsRmllbGRzKG1ldGhvZCwgYXJndW1lbnQpXG4gICAgICAgICAgICAgIDogdW5kZWZpbmVkO1xuICAgICAgICAgIGlmIChcbiAgICAgICAgICAgIGVudGl0eU1ldGhvZHMuaGFzKG1ldGhvZCkgJiZcbiAgICAgICAgICAgIChub2RlLmFyZ3VtZW50cy5sZW5ndGggPiAxIHx8XG4gICAgICAgICAgICAgICghb3B0aW9uYWwgJiYgbm9kZS5hcmd1bWVudHMubGVuZ3RoID09PSAwKSB8fFxuICAgICAgICAgICAgICAobm9kZS5hcmd1bWVudHMubGVuZ3RoID09PSAxICYmXG4gICAgICAgICAgICAgICAgaXNOb25PYmplY3RBcmd1bWVudChhcmd1bWVudCwgb3B0aW9uYWwpKSB8fFxuICAgICAgICAgICAgICBiYXJlSWQgfHxcbiAgICAgICAgICAgICAgbWlzc2luZyAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAgICkge1xuICAgICAgICAgICAgY29uc3QgeyBsaW5lLCBjaGFyYWN0ZXIgfSA9IHNvdXJjZS5nZXRMaW5lQW5kQ2hhcmFjdGVyT2ZQb3NpdGlvbihcbiAgICAgICAgICAgICAgbm9kZS5nZXRTdGFydChzb3VyY2UpXG4gICAgICAgICAgICApO1xuICAgICAgICAgICAgY29uc3QgZXhhbXBsZSA9XG4gICAgICAgICAgICAgIG1ldGhvZCA9PT0gJ3VwZGF0ZSdcbiAgICAgICAgICAgICAgICA/ICd7IGlkLCBkYXRhIH0nXG4gICAgICAgICAgICAgICAgOiBtZXRob2QgPT09ICdjcmVhdGUnXG4gICAgICAgICAgICAgICAgICA/ICd7IGRhdGEgfSdcbiAgICAgICAgICAgICAgICAgIDogb3B0aW9uYWxcbiAgICAgICAgICAgICAgICAgICAgPyAneyBxdWVyeSwgc29ydCwgbGltaXQsIHNraXAsIGZpZWxkcyB9J1xuICAgICAgICAgICAgICAgICAgICA6ICd7IGlkIH0nO1xuICAgICAgICAgICAgY29uc3QgcmVhc29uID0gbWlzc2luZ1xuICAgICAgICAgICAgICA/IGB0aGUgb2JqZWN0IGxpdGVyYWwgbXVzdCBpbmNsdWRlICR7bWlzc2luZ31gXG4gICAgICAgICAgICAgIDogYmFyZUlkXG4gICAgICAgICAgICAgICAgPyAnYSBiYXJlIG9yIGNvZXJjZWQgaWQgaXMgcmVhZCBhcyB0aGUgcGFyYW1ldGVyIG9iamVjdCBhbmQgcHJvZHVjZXMgYW4gL3VuZGVmaW5lZCByZXF1ZXN0J1xuICAgICAgICAgICAgICAgIDogJ3Bvc2l0aW9uYWwgb3Igc2NhbGFyIGFyZ3VtZW50cyBkbyBub3QgbWF0Y2ggdGhlIFNESyBjb250cmFjdCc7XG4gICAgICAgICAgICB0aHJvdyBuZXcgRXJyb3IoXG4gICAgICAgICAgICAgIGAke2ZpbGV9OiR7bGluZSArIDF9OiR7Y2hhcmFjdGVyICsgMX06IHdlYi1zZGsgZW50aXR5ICR7bWV0aG9kfSByZXF1aXJlcyAke21ldGhvZH0oJHtleGFtcGxlfSkke29wdGlvbmFsID8gJyBvciBubyBhcmd1bWVudCcgOiAnJ307ICR7cmVhc29ufS5gXG4gICAgICAgICAgICApO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICB0cy5mb3JFYWNoQ2hpbGQobm9kZSwgdmlzaXQpO1xuICAgICAgfTtcbiAgICAgIHZpc2l0KHNvdXJjZSk7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9LFxuICB9O1xufVxuIiwgImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvVXNlcnMvd2lzZG9tLmNoZW4vXHU5ODc5XHU3NkVFL3RvQlx1OEZEMFx1N0VGNFx1NEUwMFx1NEY1M1x1NTMxNlx1NUU3M1x1NTNGMC1wcm9qZWN0L2FwcC9mcm9udGVuZC9wbHVnaW5zXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvVXNlcnMvd2lzZG9tLmNoZW4vXHU5ODc5XHU3NkVFL3RvQlx1OEZEMFx1N0VGNFx1NEUwMFx1NEY1M1x1NTMxNlx1NUU3M1x1NTNGMC1wcm9qZWN0L2FwcC9mcm9udGVuZC9wbHVnaW5zL292ZXJ2aWV3LW1ldGFkYXRhLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9Vc2Vycy93aXNkb20uY2hlbi8lRTklQTElQjklRTclOUIlQUUvdG9CJUU4JUJGJTkwJUU3JUJCJUI0JUU0JUI4JTgwJUU0JUJEJTkzJUU1JThDJTk2JUU1JUI5JUIzJUU1JThGJUIwLXByb2plY3QvYXBwL2Zyb250ZW5kL3BsdWdpbnMvb3ZlcnZpZXctbWV0YWRhdGEudHNcIjtpbXBvcnQgdHlwZSB7IFBsdWdpbiB9IGZyb20gJ3ZpdGUnO1xuaW1wb3J0IHsgcGFyc2UsIHR5cGUgRGVmYXVsdFRyZWVBZGFwdGVyTWFwIH0gZnJvbSAncGFyc2U1JztcblxuZnVuY3Rpb24gZXNjYXBlSHRtbCh2YWx1ZTogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHZhbHVlLnJlcGxhY2UoLyYvZywgJyZhbXA7JykucmVwbGFjZSgvPC9nLCAnJmx0OycpLnJlcGxhY2UoLz4vZywgJyZndDsnKVxuICAgIC5yZXBsYWNlKC9cIi9nLCAnJnF1b3Q7JykucmVwbGFjZSgvJy9nLCAnJiMzOTsnKS5yZXBsYWNlKC8lL2csICcmIzM3OycpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gb3ZlcnZpZXdIdG1sUGxhY2Vob2xkZXJzKCk6IFBsdWdpbiB7XG4gIHJldHVybiB7XG4gICAgbmFtZTogJ292ZXJ2aWV3LWh0bWwtcGxhY2Vob2xkZXJzJyxcbiAgICB0cmFuc2Zvcm1JbmRleEh0bWw6IHtcbiAgICAgIG9yZGVyOiAncHJlJyxcbiAgICAgIGhhbmRsZXIoaHRtbCkge1xuICAgICAgICAvLyBHZW5lcmF0ZWQvY3VzdG9tIGluZGV4IGZpbGVzIGFsc28gc3VwcG9ydCB0aGVzZSBleGlzdGluZyBWaXRlIHBsYWNlaG9sZGVycy5cbiAgICAgICAgLy8gVXNlIHRoZW0gaW4gSFRNTCB0ZXh0L2F0dHJpYnV0ZXMgb25seTsgc2NyaXB0L3N0eWxlIHJhdyB0ZXh0IGRvZXMgbm90XG4gICAgICAgIC8vIGRlY29kZSBlbnRpdGllcy4gSmF2YVNjcmlwdCBzaG91bGQgcmVhZCBpbXBvcnQubWV0YS5lbnYgaW5zdGVhZC5cbiAgICAgICAgLy8gS2VlcCBKUyBlbnYgcmF3IGFuZCBlbmNvZGUgJSB0byBwcmV2ZW50IGEgc2Vjb25kIGludGVycG9sYXRpb24gYnkgVml0ZS5cbiAgICAgICAgcmV0dXJuIGh0bWwucmVwbGFjZSgvJVZJVEVfQVBQXyhUSVRMRXxERVNDUklQVElPTnxMT0dPX1VSTCklL2csIChfLCBrZXkpID0+XG4gICAgICAgICAgZXNjYXBlSHRtbChwcm9jZXNzLmVudltgVklURV9BUFBfJHtrZXl9YF0gPz8gJycpLFxuICAgICAgICApO1xuICAgICAgfSxcbiAgICB9LFxuICB9O1xufVxuXG5jb25zdCBmaWVsZHMgPSBuZXcgU2V0KFsndGl0bGUnLCAnZGVzY3JpcHRpb24nLCAnb2c6dGl0bGUnLCAnb2c6ZGVzY3JpcHRpb24nLCAnb2c6aW1hZ2UnLFxuICAndHdpdHRlcjp0aXRsZScsICd0d2l0dGVyOmRlc2NyaXB0aW9uJywgJ3R3aXR0ZXI6aW1hZ2UnLCAnb2c6c2l0ZV9uYW1lJywgJ29nOmltYWdlOmFsdCddKTtcbmNvbnN0IHJlcGVhdGFibGUgPSBuZXcgU2V0KFsnb2c6aW1hZ2UnLCAndHdpdHRlcjppbWFnZSddKTtcbmNvbnN0IG1hcmtlciA9ICdkYXRhLW1neC1vdmVydmlldyc7XG5cbi8vIE1hdGNoIFB5dGhvbiBzdHIuc3RyaXAoKSwgaW5jbHVkaW5nIE5FTC9jb250cm9sIHNlcGFyYXRvcnMgYW5kIGV4Y2x1ZGluZyBCT00uXG5mdW5jdGlvbiBoYXNWYWx1ZSh2YWx1ZTogc3RyaW5nKTogYm9vbGVhbiB7XG4gIHJldHVybiAvW15cXHUwMDA5LVxcdTAwMGRcXHUwMDFjLVxcdTAwMjBcXHUwMDg1XFx1MDBhMFxcdTE2ODBcXHUyMDAwLVxcdTIwMGFcXHUyMDI4XFx1MjAyOVxcdTIwMmZcXHUyMDVmXFx1MzAwMF0vdS50ZXN0KHZhbHVlKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZpbmFsaXplSGVhZE1ldGFkYXRhKGh0bWw6IHN0cmluZyk6IHN0cmluZyB7XG4gIGNvbnN0IGR1cGxpY2F0ZXM6IG51bWJlcltdID0gW107XG4gIGNvbnN0IGRvY3VtZW50ID0gcGFyc2UoaHRtbCwgeyBzb3VyY2VDb2RlTG9jYXRpb25JbmZvOiB0cnVlLCBvblBhcnNlRXJyb3IoZXJyb3IpIHtcbiAgICBpZiAoZXJyb3IuY29kZSA9PT0gJ2R1cGxpY2F0ZS1hdHRyaWJ1dGUnKSBkdXBsaWNhdGVzLnB1c2goZXJyb3Iuc3RhcnRPZmZzZXQpO1xuICB9IH0pO1xuICBjb25zdCBpc0VsZW1lbnQgPSAobm9kZTogRGVmYXVsdFRyZWVBZGFwdGVyTWFwWydub2RlJ10pOiBub2RlIGlzIERlZmF1bHRUcmVlQWRhcHRlck1hcFsnZWxlbWVudCddID0+ICd0YWdOYW1lJyBpbiBub2RlO1xuICBjb25zdCByb290ID0gZG9jdW1lbnQuY2hpbGROb2Rlcy5maW5kKChub2RlKSA9PiBpc0VsZW1lbnQobm9kZSkgJiYgbm9kZS50YWdOYW1lID09PSAnaHRtbCcpO1xuICBjb25zdCBoZWFkID0gcm9vdCAmJiBpc0VsZW1lbnQocm9vdCkgPyByb290LmNoaWxkTm9kZXMuZmluZCgobm9kZSkgPT4gaXNFbGVtZW50KG5vZGUpICYmIG5vZGUudGFnTmFtZSA9PT0gJ2hlYWQnKSA6IHVuZGVmaW5lZDtcbiAgaWYgKCFoZWFkIHx8ICFpc0VsZW1lbnQoaGVhZCkgfHwgIWhlYWQuc291cmNlQ29kZUxvY2F0aW9uPy5lbmRUYWcpIHJldHVybiBodG1sO1xuICBjb25zdCBoZWFkU3RhcnQgPSBoZWFkLnNvdXJjZUNvZGVMb2NhdGlvbi5zdGFydE9mZnNldDtcbiAgY29uc3QgaGVhZEVuZCA9IGhlYWQuc291cmNlQ29kZUxvY2F0aW9uLmVuZFRhZy5zdGFydE9mZnNldDtcbiAgY29uc3QgZ3JvdXBzID0gbmV3IE1hcDxzdHJpbmcsIHsgc3RhcnQ6IG51bWJlcjsgZW5kOiBudW1iZXI7IG1hbmFnZWQ6IGJvb2xlYW47XG4gICAgdmFsdWU6IHN0cmluZzsgcHJlZml4OiBib29sZWFuIH1bXT4oKTtcbiAgbGV0IGFtYmlndW91cyA9IGZhbHNlO1xuICBmb3IgKGNvbnN0IGVsZW1lbnQgb2YgaGVhZC5jaGlsZE5vZGVzLmZpbHRlcihpc0VsZW1lbnQpKSB7XG4gICAgaWYgKCFbJ3RpdGxlJywgJ21ldGEnXS5pbmNsdWRlcyhlbGVtZW50LnRhZ05hbWUpKSBjb250aW51ZTtcbiAgICBjb25zdCBsb2NhdGlvbiA9IGVsZW1lbnQuc291cmNlQ29kZUxvY2F0aW9uO1xuICAgIGlmICghbG9jYXRpb24gfHwgbG9jYXRpb24uc3RhcnRPZmZzZXQgPCBoZWFkU3RhcnQgfHwgbG9jYXRpb24uZW5kT2Zmc2V0ID4gaGVhZEVuZCkgcmV0dXJuIGh0bWw7XG4gICAgY29uc3QgYXR0cnMgPSBuZXcgTWFwKGVsZW1lbnQuYXR0cnMubWFwKCh7IG5hbWUsIHZhbHVlIH0pID0+IFtuYW1lLCB2YWx1ZV0pKTtcbiAgICBjb25zdCBpc1RpdGxlID0gZWxlbWVudC50YWdOYW1lID09PSAndGl0bGUnO1xuICAgIGNvbnN0IGlkZW50aXRpZXMgPSBbJ25hbWUnLCAncHJvcGVydHknXS5maWx0ZXIoKG5hbWUpID0+IGF0dHJzLmhhcyhuYW1lKSk7XG4gICAgaWYgKCghaXNUaXRsZSAmJiBpZGVudGl0aWVzLmxlbmd0aCA+IDEpIHx8IGR1cGxpY2F0ZXMuc29tZSgob2Zmc2V0KSA9PlxuICAgICAgb2Zmc2V0ID49IGxvY2F0aW9uLnN0YXJ0T2Zmc2V0ICYmIG9mZnNldCA8IChsb2NhdGlvbi5zdGFydFRhZz8uZW5kT2Zmc2V0ID8/IGxvY2F0aW9uLmVuZE9mZnNldCkpKSB7XG4gICAgICBhbWJpZ3VvdXMgPSB0cnVlO1xuICAgICAgY29udGludWU7IC8vIFNoYXJlZC9kdXBsaWNhdGUgYXR0cmlidXRlcyBtdXN0IHJldGFpbiBhbGwgdGhlaXIgc291cmNlIGRhdGEuXG4gICAgfVxuICAgIGNvbnN0IGtleSA9IGlzVGl0bGUgPyAndGl0bGUnIDogKGF0dHJzLmdldChpZGVudGl0aWVzWzBdKSA/PyAnJykudG9Mb3dlckNhc2UoKTtcbiAgICAvLyBBIG1ldGEgbmFtZWQgXCJ0aXRsZVwiIGlzIGluZGVwZW5kZW50IG9mIHRoZSBkb2N1bWVudCdzIHRpdGxlIGVsZW1lbnQuXG4gICAgaWYgKCFmaWVsZHMuaGFzKGtleSkgfHwgKCFpc1RpdGxlICYmIGtleSA9PT0gJ3RpdGxlJykpIGNvbnRpbnVlO1xuICAgIGNvbnN0IG5vZGVzID0gZ3JvdXBzLmdldChrZXkpID8/IFtdO1xuICAgIG5vZGVzLnB1c2goeyBzdGFydDogbG9jYXRpb24uc3RhcnRPZmZzZXQsIGVuZDogbG9jYXRpb24uZW5kT2Zmc2V0LFxuICAgICAgbWFuYWdlZDogKGF0dHJzLmdldChtYXJrZXIpID8/ICcnKS50b0xvd2VyQ2FzZSgpID09PSBrZXksXG4gICAgICB2YWx1ZTogaXNUaXRsZSA/IGVsZW1lbnQuY2hpbGROb2Rlcy5tYXAoKG5vZGUpID0+ICd2YWx1ZScgaW4gbm9kZSA/IG5vZGUudmFsdWUgOiAnJykuam9pbignJylcbiAgICAgICAgOiBhdHRycy5nZXQoJ2NvbnRlbnQnKSA/PyAnJywgcHJlZml4OiBhdHRycy5oYXMobWFya2VyICsgJy1wcmVmaXgnKSB9KTtcbiAgICBncm91cHMuc2V0KGtleSwgbm9kZXMpO1xuICB9XG4gIGNvbnN0IHJlbW92YWxzOiB7IHN0YXJ0OiBudW1iZXI7IGVuZDogbnVtYmVyIH1bXSA9IFtdO1xuICBmb3IgKGNvbnN0IFtrZXksIG5vZGVzXSBvZiBncm91cHMpIHtcbiAgICBjb25zdCBwYWdlID0gbm9kZXMuZmlsdGVyKChub2RlKSA9PiAhbm9kZS5tYW5hZ2VkICYmIGhhc1ZhbHVlKG5vZGUudmFsdWUpKTtcbiAgICBpZiAoYW1iaWd1b3VzKSB7XG4gICAgICBpZiAocGFnZS5sZW5ndGgpIHJlbW92YWxzLnB1c2goLi4ubm9kZXMuZmlsdGVyKChub2RlKSA9PiBub2RlLm1hbmFnZWQpKTtcbiAgICAgIGNvbnRpbnVlO1xuICAgIH1cbiAgICBjb25zdCBtYW5hZ2VkID0gbm9kZXMuZmlsdGVyKChub2RlKSA9PiBub2RlLm1hbmFnZWQpO1xuICAgIGNvbnN0IGRlZmF1bHRzID0gbWFuYWdlZC5maWx0ZXIoKG5vZGUpID0+IGhhc1ZhbHVlKG5vZGUudmFsdWUpKTtcbiAgICAvLyBBbiBleHBsaWNpdGx5IGZvcm1hdHRlZCBkZWZhdWx0IGVtaXR0ZWQgYnkgdGhlIHJlbmRlcmVyIHN1cGVyc2VkZXMgdGhlIGJhc2UuXG4gICAgLy8gS2VlcCBvbmUgZW1wdHkgbWFuYWdlZCBub2RlIHdoZW4gbm8gdmFsdWUgZXhpc3RzLCByZXRhaW5pbmcgaXRzIHNvdXJjZSBtYXJrZXIuXG4gICAgY29uc3QgZmFsbGJhY2sgPSBkZWZhdWx0cy5maW5kKChub2RlKSA9PiBub2RlLnByZWZpeCkgPz8gZGVmYXVsdHNbMF1cbiAgICAgID8/IG1hbmFnZWQuZmluZCgobm9kZSkgPT4gbm9kZS5wcmVmaXgpID8/IG1hbmFnZWRbMF07XG4gICAgY29uc3Qga2VlcCA9IHBhZ2UubGVuZ3RoID8gKHJlcGVhdGFibGUuaGFzKGtleSkgPyBwYWdlIDogcGFnZS5zbGljZSgwLCAxKSlcbiAgICAgIDogZmFsbGJhY2sgPyBbZmFsbGJhY2tdIDogbm9kZXMuZmlsdGVyKChub2RlKSA9PiAhbm9kZS5tYW5hZ2VkKTtcbiAgICByZW1vdmFscy5wdXNoKC4uLm5vZGVzLmZpbHRlcigobm9kZSkgPT4gIWtlZXAuaW5jbHVkZXMobm9kZSkpKTtcbiAgfVxuICAvLyBFZGl0IG9yaWdpbmFsIGhlYWQgc3BhbnMuIEhUTUw1IHBhcnNpbmcgbmV2ZXIgc2VyaWFsaXplcyBvciBtb2RpZmllcyB0aGUgYm9keS5cbiAgZm9yIChjb25zdCB7IHN0YXJ0LCBlbmQgfSBvZiByZW1vdmFscy5zb3J0KChhLCBiKSA9PiBiLnN0YXJ0IC0gYS5zdGFydCkpIHtcbiAgICBodG1sID0gaHRtbC5zbGljZSgwLCBzdGFydCkgKyBodG1sLnNsaWNlKGVuZCk7XG4gIH1cbiAgcmV0dXJuIGh0bWw7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBwYWdlTWV0YWRhdGEoKTogUGx1Z2luIHtcbiAgcmV0dXJuIHtcbiAgICBuYW1lOiAncGFnZS1tZXRhZGF0YScsXG4gICAgYXBwbHk6ICdidWlsZCcsXG4gICAgZW5mb3JjZTogJ3Bvc3QnLFxuICAgIGdlbmVyYXRlQnVuZGxlKF8sIGJ1bmRsZSkge1xuICAgICAgZm9yIChjb25zdCBbZmlsZU5hbWUsIGFzc2V0XSBvZiBPYmplY3QuZW50cmllcyhidW5kbGUpKSB7XG4gICAgICAgIGlmIChmaWxlTmFtZS5lbmRzV2l0aCgnLmh0bWwnKSAmJiBhc3NldC50eXBlID09PSAnYXNzZXQnICYmIHR5cGVvZiBhc3NldC5zb3VyY2UgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgYXNzZXQuc291cmNlID0gZmluYWxpemVIZWFkTWV0YWRhdGEoYXNzZXQuc291cmNlKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0sXG4gIH07XG59XG4iXSwKICAibWFwcGluZ3MiOiAiO0FBQXlaLFNBQVMsb0JBQW9CO0FBQ3RiLE9BQU8sV0FBVztBQUNsQixPQUFPQSxTQUFRO0FBQ2YsT0FBT0MsV0FBVTtBQUNqQixTQUFTLHlCQUF5QjtBQUNsQyxTQUFTLGFBQWE7QUFDdEIsU0FBUywyQkFBMkI7QUFDcEMsT0FBTyxhQUFhOzs7QUNQbWEsT0FBT0MsV0FBVTs7O0FDQTdCLE9BQU8sUUFBUTtBQUMxYixPQUFPLFVBQVU7QUFDakIsU0FBUyxxQkFBcUI7QUFGa00sSUFBTSwyQ0FBMkM7QUFJalIsSUFBTSxjQUFjLGNBQWMsd0NBQWU7QUFDakQsSUFBTUMsYUFBWSxLQUFLLFFBQVEsV0FBVztBQUMxQyxJQUFNLGNBQWMsS0FBSyxRQUFRQSxZQUFXLElBQUk7QUFFekMsSUFBTSxnQkFBZ0IsS0FBSyxRQUFRLGFBQWEsT0FBTyxTQUFTO0FBRWhFLFNBQVMsMkJBQTJCLGNBQWM7QUFDdkQsUUFBTSxhQUFhLGFBQ2hCLFFBQVEsT0FBTyxHQUFHLEVBQ2xCLFFBQVEsZ0JBQWdCLEVBQUUsRUFDMUIsUUFBUSxTQUFTLEVBQUU7QUFFdEIsU0FBTyxhQUFhLFNBQVMsVUFBVSxNQUFNO0FBQy9DO0FBRU8sU0FBUyxxQkFBcUIsS0FBSyxTQUFTLENBQUMsR0FBRztBQUNyRCxNQUFJLENBQUMsR0FBRyxXQUFXLEdBQUcsR0FBRztBQUN2QixXQUFPO0FBQUEsRUFDVDtBQUVBLGFBQVcsU0FBUyxHQUFHLFlBQVksS0FBSyxFQUFFLGVBQWUsS0FBSyxDQUFDLEdBQUc7QUFDaEUsUUFBSSxNQUFNLEtBQUssV0FBVyxHQUFHLEdBQUc7QUFDOUI7QUFBQSxJQUNGO0FBRUEsVUFBTSxXQUFXLEtBQUssS0FBSyxLQUFLLE1BQU0sSUFBSTtBQUMxQyxRQUFJLE1BQU0sWUFBWSxHQUFHO0FBQ3ZCLDJCQUFxQixVQUFVLE1BQU07QUFDckM7QUFBQSxJQUNGO0FBRUEsUUFBSSxNQUFNLE9BQU8sS0FBSyxNQUFNLEtBQUssU0FBUyxLQUFLLEdBQUc7QUFDaEQsYUFBTyxLQUFLLFFBQVE7QUFBQSxJQUN0QjtBQUFBLEVBQ0Y7QUFFQSxTQUFPO0FBQ1Q7OztBRHRDTyxTQUFTLGdCQUFnQjtBQUM5QixRQUFNLFFBQVEscUJBQXFCLGFBQWE7QUFFaEQsUUFBTSxTQUFTLElBQUksSUFBSSxNQUFNLFNBQVMsSUFBSSxDQUFDLFFBQVEsSUFBSSxDQUFDLENBQUM7QUFFekQsYUFBVyxZQUFZLE9BQU87QUFDNUIsVUFBTSxlQUFlQyxNQUFLLFNBQVMsZUFBZSxRQUFRO0FBQzFELFdBQU8sSUFBSSwyQkFBMkIsWUFBWSxDQUFDO0FBQUEsRUFDckQ7QUFFQSxTQUFPLE1BQU0sS0FBSyxNQUFNLEVBQUUsS0FBSztBQUNqQzs7O0FFZHliLE9BQU9DLFNBQVE7QUFDeGMsT0FBT0MsV0FBVTtBQUdqQixTQUFTLHVCQUF1QixLQUFLO0FBQ25DLFFBQU0sU0FBUyxDQUFDO0FBRWhCLGFBQVcsWUFBWSxxQkFBcUIsR0FBRyxHQUFHO0FBQ2hELFVBQU0sZUFBZUMsTUFBSyxTQUFTLGVBQWUsUUFBUTtBQUMxRCxVQUFNLFFBQVEsMkJBQTJCLFlBQVk7QUFDckQsV0FBTyxLQUFLLElBQUlDLElBQUcsU0FBUyxRQUFRLEVBQUU7QUFBQSxFQUN4QztBQUVBLFNBQU87QUFDVDtBQUVBLFNBQVMsc0JBQXNCLFlBQVk7QUFDekMsUUFBTSxRQUFRLE9BQU8sT0FBTyxVQUFVLEVBQUUsT0FBTyxDQUFDLFVBQVUsaUJBQWlCLElBQUk7QUFFL0UsTUFBSSxNQUFNLFdBQVcsR0FBRztBQUN0QixXQUFPO0FBQUEsRUFDVDtBQUVBLFNBQU8sSUFBSSxLQUFLLEtBQUssSUFBSSxHQUFHLE1BQU0sSUFBSSxDQUFDLFNBQVMsS0FBSyxRQUFRLENBQUMsQ0FBQyxDQUFDO0FBQ2xFO0FBRU8sU0FBUyxvQkFBb0I7QUFDbEMsUUFBTSxpQkFBaUIsdUJBQXVCLGFBQWE7QUFDM0QsUUFBTSxxQkFBcUIsc0JBQXNCLGNBQWM7QUFFL0QsU0FBTztBQUFBLElBQ0wsR0FBSSxxQkFBcUIsRUFBRSxVQUFVLG1CQUFtQixJQUFJLENBQUM7QUFBQSxJQUM3RCxHQUFHO0FBQUEsRUFDTDtBQUNGOzs7QUNsQ3liLE9BQU8sUUFBUTtBQUN4YyxTQUFTLHFCQUFtRDtBQUk1RCxTQUFTLFNBQVMsTUFBdUI7QUFDdkMsTUFBSSxHQUFHLGFBQWEsSUFBSSxFQUFHLFFBQU8sS0FBSztBQUN2QyxNQUNFLEdBQUcsMEJBQTBCLElBQUksS0FDakMsR0FBRyxlQUFlLElBQUksS0FDdEIsR0FBRyxzQkFBc0IsSUFBSSxLQUM3QixHQUFHLG9CQUFvQixJQUFJLEdBQzNCO0FBQ0EsV0FBTyxTQUFTLEtBQUssVUFBVTtBQUFBLEVBQ2pDO0FBQ0EsTUFDRSxHQUFHLGdCQUFnQixJQUFJLEtBQ3ZCLEdBQUcscUJBQXFCLElBQUksS0FDNUIsR0FBRyxzQkFBc0IsSUFBSSxHQUM3QjtBQUNBLFdBQU8sWUFBWSxLQUFLLE1BQU0sUUFBUSxFQUFFO0FBQUEsRUFDMUM7QUFDQSxNQUFJLEdBQUcsbUJBQW1CLElBQUksS0FBSyxHQUFHLGtCQUFrQixJQUFJLEdBQUc7QUFDN0QsVUFBTSxRQUFRLEtBQUssaUJBQWlCO0FBQUEsTUFBUSxZQUMxQyxPQUFPLE1BQU0sSUFBSSxVQUFRLFNBQVMsS0FBSyxVQUFVLENBQUM7QUFBQSxJQUNwRDtBQUNBLFdBQU8sU0FBUyxLQUFLLE1BQU0sUUFBUSxFQUFFLElBQUksT0FBTyxLQUFLLEdBQUcsS0FBSyxFQUFFO0FBQUEsRUFDakU7QUFDQSxNQUFJLEdBQUcsMkJBQTJCLElBQUk7QUFDcEMsV0FBTyxHQUFHLFNBQVMsS0FBSyxVQUFVLENBQUMsSUFBSSxLQUFLLEtBQUssSUFBSTtBQUN2RCxNQUFJLEdBQUcsaUJBQWlCLElBQUksR0FBRztBQUM3QixXQUFPLEdBQUcsU0FBUyxLQUFLLFVBQVUsQ0FBQyxJQUFJLEtBQUssVUFBVSxJQUFJLFFBQVEsRUFBRSxLQUFLLEdBQUcsQ0FBQztBQUFBLEVBQy9FO0FBQ0EsTUFBSSxHQUFHLDBCQUEwQixJQUFJLEdBQUc7QUFDdEMsV0FBTyxJQUFJLEtBQUssV0FDYixJQUFJLGNBQVk7QUFDZixVQUFJLEdBQUcscUJBQXFCLFFBQVE7QUFDbEMsZUFBTyxHQUFHLFNBQVMsS0FBSyxRQUFRLENBQUMsSUFBSSxTQUFTLFNBQVMsV0FBVyxDQUFDO0FBQ3JFLFVBQUksR0FBRyw4QkFBOEIsUUFBUTtBQUMzQyxlQUFPLFNBQVMsS0FBSztBQUN2QixVQUFJLEdBQUcsbUJBQW1CLFFBQVE7QUFDaEMsZUFBTyxNQUFNLFNBQVMsU0FBUyxVQUFVLENBQUM7QUFDNUMsYUFBTyxTQUFTLE1BQU0sUUFBUSxLQUFLO0FBQUEsSUFDckMsQ0FBQyxFQUNBLEtBQUssRUFDTCxLQUFLLEdBQUcsQ0FBQztBQUFBLEVBQ2Q7QUFDQSxTQUFPLEdBQUcsV0FBVyxLQUFLLElBQUk7QUFDaEM7QUFFQSxTQUFTLG1CQUFtQixNQUFjLE1BQXNCO0FBQzlELFFBQU0sU0FBUyxHQUFHLGlCQUFpQixNQUFNLE1BQU0sR0FBRyxhQUFhLFFBQVEsSUFBSTtBQUMzRSxRQUFNLFVBQW9CLENBQUM7QUFFM0IsYUFBVyxhQUFhLE9BQU8sWUFBWTtBQUN6QyxRQUNFLEdBQUcsc0JBQXNCLFNBQVMsS0FDbEMsR0FBRyxtQkFBbUIsU0FBUyxHQUMvQjtBQUNBLFlBQU0sV0FBVyxVQUFVLFdBQVc7QUFBQSxRQUNwQyxjQUFZLFNBQVMsU0FBUyxHQUFHLFdBQVc7QUFBQSxNQUM5QztBQUNBLFlBQU0sZ0JBQWdCLFVBQVUsV0FBVztBQUFBLFFBQ3pDLGNBQVksU0FBUyxTQUFTLEdBQUcsV0FBVztBQUFBLE1BQzlDO0FBQ0EsVUFBSSxpQkFBaUIsU0FBUyxLQUFLLFVBQVUsTUFBTSxRQUFRLEVBQUUsR0FBRztBQUM5RCxnQkFBUTtBQUFBLFVBQ04sR0FBRyxnQkFBZ0IsWUFBWSxXQUFXLFdBQVcsT0FBTyxJQUFJLFNBQVMsU0FBUyxDQUFDO0FBQUEsUUFDckY7QUFBQSxNQUNGO0FBQUEsSUFDRixXQUFXLEdBQUcsb0JBQW9CLFNBQVMsR0FBRztBQUM1QyxZQUFNLFdBQVcsVUFBVSxXQUFXO0FBQUEsUUFDcEMsY0FBWSxTQUFTLFNBQVMsR0FBRyxXQUFXO0FBQUEsTUFDOUM7QUFDQSxpQkFBVyxlQUFlLFVBQVUsZ0JBQWdCLGNBQWM7QUFDaEUsWUFDRSxHQUFHLGFBQWEsWUFBWSxJQUFJLEtBQ2hDLFNBQVMsS0FBSyxZQUFZLEtBQUssSUFBSSxLQUNuQyxZQUFZLGFBQ1o7QUFDQSxrQkFBUTtBQUFBLFlBQ04sR0FBRyxXQUFXLFdBQVcsT0FBTyxJQUFJLFlBQVksS0FBSyxJQUFJLElBQUksU0FBUyxZQUFZLFdBQVcsQ0FBQztBQUFBLFVBQ2hHO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGLFdBQVcsR0FBRyxtQkFBbUIsU0FBUyxHQUFHO0FBQzNDLGNBQVEsS0FBSyxXQUFXLFNBQVMsVUFBVSxVQUFVLENBQUMsRUFBRTtBQUFBLElBQzFELFdBQVcsR0FBRyxvQkFBb0IsU0FBUyxLQUFLLENBQUMsVUFBVSxZQUFZO0FBQ3JFLFlBQU0sU0FBUyxVQUFVO0FBQ3pCLFlBQU0sUUFDSixVQUFVLEdBQUcsZUFBZSxNQUFNLElBQzlCLE9BQU8sU0FDSixPQUFPLGFBQVcsQ0FBQyxRQUFRLFVBQVUsRUFDckM7QUFBQSxRQUNDLGFBQ0UsR0FBRyxRQUFRLGNBQWMsUUFBUSxRQUFRLEtBQUssSUFBSSxJQUFJLFFBQVEsS0FBSyxJQUFJO0FBQUEsTUFDM0UsRUFDQyxLQUFLLEVBQ0wsS0FBSyxHQUFHLElBQ1YsUUFBUSxRQUFRLEtBQUs7QUFDNUIsVUFBSTtBQUNGLGdCQUFRO0FBQUEsVUFDTixXQUFXLFVBQVUsaUJBQWlCLFFBQVEsS0FBSyxFQUFFLElBQUksS0FBSztBQUFBLFFBQ2hFO0FBQUEsSUFDSjtBQUFBLEVBQ0Y7QUFFQSxTQUFPLEtBQUssVUFBVSxRQUFRLEtBQUssQ0FBQztBQUN0QztBQUVPLFNBQVMsZ0JBQXdCO0FBQ3RDLFFBQU0sYUFBYSxvQkFBSSxJQUFvQjtBQUMzQyxRQUFNLFdBQVcsQ0FBQyxPQUNoQixrQkFBa0IsS0FBSyxFQUFFLEtBQ3pCLENBQUMsR0FBRyxTQUFTLGdCQUFnQixLQUM3QixDQUFDLEdBQUcsU0FBUyxJQUFJO0FBRW5CLFNBQU87QUFBQSxJQUNMLE1BQU07QUFBQSxJQUNOLE9BQU87QUFBQSxJQUNQLFNBQVM7QUFBQSxJQUNULFVBQVUsTUFBTSxJQUFJLFNBQVM7QUFDM0IsWUFBTSxPQUFPLGNBQWMsRUFBRTtBQUM3QixVQUFJLENBQUMsU0FBUyxPQUFPLFNBQVMsSUFBSSxLQUFLLENBQUMsV0FBVyxJQUFJLElBQUksR0FBRztBQUM1RCxtQkFBVyxJQUFJLE1BQU0sbUJBQW1CLE1BQU0sSUFBSSxDQUFDO0FBQUEsTUFDckQ7QUFBQSxJQUNGO0FBQUEsSUFDQSxNQUFNLGdCQUFnQixFQUFFLE1BQU0sTUFBTSxTQUFTLFFBQVEsVUFBVSxHQUFHO0FBQ2hFLFlBQU0sTUFBTSxjQUFjLElBQUk7QUFDOUIsWUFBTSxXQUFXLFdBQVcsSUFBSSxHQUFHO0FBQ25DLFVBQUksYUFBYSxVQUFhLFFBQVEsV0FBVyxFQUFHO0FBRXBELFlBQU0sT0FBTyxtQkFBbUIsTUFBTSxLQUFLLEdBQUcsR0FBRztBQUNqRCxpQkFBVyxJQUFJLEtBQUssSUFBSTtBQUN4QixVQUFJLGFBQWEsS0FBTTtBQUl2QixZQUFNLGNBQWMsb0JBQUksSUFBZ0I7QUFDeEMsaUJBQVcsVUFBVSxTQUFTO0FBQzVCLGVBQU8sWUFBWTtBQUFBLFVBQ2pCO0FBQUEsVUFDQTtBQUFBLFVBQ0E7QUFBQSxVQUNBO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxhQUFPLEdBQUcsS0FBSyxFQUFFLE1BQU0sZUFBZSxNQUFNLElBQUksQ0FBQztBQUNqRCxhQUFPLENBQUM7QUFBQSxJQUNWO0FBQUEsSUFDQSxZQUFZLElBQUksRUFBRSxNQUFNLEdBQUc7QUFDekIsVUFBSSxVQUFVLFNBQVUsWUFBVyxPQUFPLGNBQWMsRUFBRSxDQUFDO0FBQUEsSUFDN0Q7QUFBQSxFQUNGO0FBQ0Y7OztBQzFKaWQsT0FBT0MsU0FBUTtBQUNoZSxTQUFTLGlCQUFBQyxzQkFBa0M7QUFFM0MsSUFBTSxnQkFBZ0Isb0JBQUksSUFBSTtBQUFBLEVBQzVCO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFDRixDQUFDO0FBQ0QsSUFBTSx3QkFBd0Isb0JBQUksSUFBSSxDQUFDLFNBQVMsVUFBVSxDQUFDO0FBQzNELElBQU0sZ0JBQWdCLG9CQUFJLElBQUksQ0FBQyxPQUFPLFVBQVUsUUFBUSxDQUFDO0FBRXpELElBQU0sYUFBYTtBQUNuQixJQUFNLGtCQUFrQixvQkFBSSxJQUFJLENBQUMsVUFBVSxVQUFVLFVBQVUsQ0FBQztBQUVoRSxTQUFTLE9BQU8sWUFBMEM7QUFDeEQsTUFDRUMsSUFBRywwQkFBMEIsVUFBVSxLQUN2Q0EsSUFBRyxlQUFlLFVBQVUsS0FDNUJBLElBQUcsMEJBQTBCLFVBQVUsS0FDdkNBLElBQUcsc0JBQXNCLFVBQVUsS0FDbkNBLElBQUcsb0JBQW9CLFVBQVUsR0FDakM7QUFDQSxXQUFPLE9BQU8sV0FBVyxVQUFVO0FBQUEsRUFDckM7QUFDQSxTQUFPO0FBQ1Q7QUFFQSxTQUFTLGlCQUFpQixNQUEyQztBQUNuRSxNQUFJQSxJQUFHLGFBQWEsSUFBSSxLQUFLQSxJQUFHLGdCQUFnQixJQUFJLEtBQUtBLElBQUcsaUJBQWlCLElBQUk7QUFDL0UsV0FBTyxLQUFLO0FBQ2QsTUFBSSxDQUFDQSxJQUFHLHVCQUF1QixJQUFJLEVBQUcsUUFBTztBQUM3QyxRQUFNLGFBQWEsT0FBTyxLQUFLLFVBQVU7QUFDekMsU0FBT0EsSUFBRyxnQkFBZ0IsVUFBVSxJQUFJLFdBQVcsT0FBTztBQUM1RDtBQUVBLFNBQVMsaUJBQWlCLFVBQWtDO0FBQzFELFFBQU0sYUFBYSxPQUFPLFFBQVE7QUFDbEMsUUFBTSxPQUFPQSxJQUFHLGFBQWEsVUFBVSxJQUNuQyxXQUFXLE9BQ1hBLElBQUcsMkJBQTJCLFVBQVUsSUFDdEMsV0FBVyxLQUFLLE9BQ2hCQSxJQUFHLDBCQUEwQixVQUFVLEtBQ3JDLFdBQVcsc0JBQ1hBLElBQUcsZ0JBQWdCLFdBQVcsa0JBQWtCLElBQ2hELFdBQVcsbUJBQW1CLE9BQzlCO0FBQ1IsU0FBTyxTQUFTLFVBQWEsV0FBVyxLQUFLLElBQUk7QUFDbkQ7QUFFQSxTQUFTLG1CQUFtQixVQUFrQztBQUM1RCxRQUFNLGFBQWEsT0FBTyxRQUFRO0FBQ2xDLE1BQUksQ0FBQ0EsSUFBRyxpQkFBaUIsVUFBVSxFQUFHLFFBQU87QUFDN0MsUUFBTSxTQUFTLE9BQU8sV0FBVyxVQUFVO0FBQzNDLE1BQUlBLElBQUcsYUFBYSxNQUFNLEVBQUcsUUFBTyxnQkFBZ0IsSUFBSSxPQUFPLElBQUk7QUFDbkUsU0FDRUEsSUFBRywyQkFBMkIsTUFBTSxNQUNuQyxPQUFPLEtBQUssU0FBUyxjQUFjLE9BQU8sS0FBSyxTQUFTO0FBRTdEO0FBRUEsU0FBUyxxQkFDUCxRQUNBLFVBQ29CO0FBQ3BCLFFBQU0sYUFBYSxPQUFPLFFBQVE7QUFDbEMsTUFBSSxDQUFDQSxJQUFHLDBCQUEwQixVQUFVLEVBQUcsUUFBTztBQUN0RCxRQUFNLFFBQVEsb0JBQUksSUFBWTtBQUM5QixhQUFXLFlBQVksV0FBVyxZQUFZO0FBQzVDLFFBQUlBLElBQUcsbUJBQW1CLFFBQVEsRUFBRyxRQUFPO0FBQzVDLFFBQUksQ0FBQyxTQUFTLEtBQU07QUFDcEIsVUFBTSxPQUFPLGlCQUFpQixTQUFTLElBQUk7QUFDM0MsUUFBSSxTQUFTLE9BQVcsUUFBTztBQUMvQixVQUFNLElBQUksSUFBSTtBQUFBLEVBQ2hCO0FBQ0EsTUFBSSxXQUFXLFNBQVUsUUFBTyxNQUFNLElBQUksTUFBTSxJQUFJLFNBQVk7QUFDaEUsTUFBSSxXQUFXLFVBQVU7QUFDdkIsVUFBTSxVQUFVLENBQUMsTUFBTSxNQUFNLEVBQUUsT0FBTyxVQUFRLENBQUMsTUFBTSxJQUFJLElBQUksQ0FBQztBQUM5RCxXQUFPLFFBQVEsU0FBUyxRQUFRLEtBQUssT0FBTyxJQUFJO0FBQUEsRUFDbEQ7QUFDQSxNQUFJLGNBQWMsSUFBSSxNQUFNLEVBQUcsUUFBTyxNQUFNLElBQUksSUFBSSxJQUFJLFNBQVk7QUFDcEUsU0FBTztBQUNUO0FBRUEsU0FBUyxtQkFBbUIsWUFBb0M7QUFDOUQsUUFBTSxVQUFVLE9BQU8sVUFBVTtBQUNqQyxNQUFJQSxJQUFHLDJCQUEyQixPQUFPLEdBQUc7QUFDMUMsUUFBSSxRQUFRLEtBQUssU0FBUyxZQUFZO0FBQ3BDLFlBQU0sUUFBUSxPQUFPLFFBQVEsVUFBVTtBQUN2QyxhQUNHQSxJQUFHLGFBQWEsS0FBSyxLQUFLLE1BQU0sU0FBUyxZQUN6Q0EsSUFBRywyQkFBMkIsS0FBSyxLQUFLLE1BQU0sS0FBSyxTQUFTO0FBQUEsSUFFakU7QUFDQSxXQUFPLG1CQUFtQixRQUFRLFVBQVU7QUFBQSxFQUM5QztBQUNBLE1BQUlBLElBQUcsMEJBQTBCLE9BQU8sR0FBRztBQUN6QyxXQUFPLG1CQUFtQixRQUFRLFVBQVU7QUFBQSxFQUM5QztBQUNBLFNBQU87QUFDVDtBQUVPLFNBQVMsd0JBQXdCLFlBQTRCO0FBQ2xFLFFBQU0sU0FBUyxHQUFHQyxlQUFjLFVBQVUsRUFBRSxRQUFRLE9BQU8sRUFBRSxDQUFDO0FBRTlELFNBQU87QUFBQSxJQUNMLE1BQU07QUFBQSxJQUNOLFNBQVM7QUFBQSxJQUNULFVBQVUsTUFBTSxJQUFJO0FBQ2xCLFlBQU0sT0FBT0EsZUFBYyxHQUFHLE1BQU0sS0FBSyxDQUFDLEVBQUUsQ0FBQyxDQUFDO0FBQzlDLFVBQ0UsQ0FBQyxLQUFLLFdBQVcsTUFBTSxLQUN2QixDQUFDLGFBQWEsS0FBSyxJQUFJLEtBQ3ZCLENBQUMsS0FBSyxTQUFTLFVBQVUsS0FDekIsQ0FBQyxDQUFDLEdBQUcsYUFBYSxFQUFFLEtBQUssWUFBVSxLQUFLLFNBQVMsTUFBTSxDQUFDLEdBQ3hEO0FBQ0EsZUFBTztBQUFBLE1BQ1Q7QUFFQSxZQUFNLFNBQVNELElBQUc7QUFBQSxRQUNoQjtBQUFBLFFBQ0E7QUFBQSxRQUNBQSxJQUFHLGFBQWE7QUFBQSxRQUNoQjtBQUFBLE1BQ0Y7QUFDQSxZQUFNLHNCQUFzQixDQUMxQixVQUNBLGFBQ1k7QUFDWixjQUFNLGFBQWEsT0FBTyxRQUFRO0FBQ2xDLGVBQ0VBLElBQUcsb0JBQW9CLFVBQVUsS0FDakNBLElBQUcscUJBQXFCLFVBQVUsS0FDbENBLElBQUcsaUJBQWlCLFVBQVUsS0FDOUJBLElBQUcsZ0JBQWdCLFVBQVUsS0FDN0JBLElBQUcsd0JBQXdCLFVBQVUsS0FDckNBLElBQUcsbUJBQW1CLFVBQVUsS0FDaENBLElBQUcsbUJBQW1CLFVBQVUsS0FDaEMsV0FBVyxTQUFTQSxJQUFHLFdBQVcsZUFDbEMsV0FBVyxTQUFTQSxJQUFHLFdBQVcsZ0JBQ2xDQSxJQUFHLHlCQUF5QixVQUFVLEtBQ3RDQSxJQUFHLGdCQUFnQixVQUFVLEtBQzdCQSxJQUFHLHFCQUFxQixVQUFVLEtBQ2pDLENBQUMsYUFDQyxXQUFXLFNBQVNBLElBQUcsV0FBVyxlQUNqQ0EsSUFBRyxpQkFBaUIsVUFBVSxLQUM3QkEsSUFBRyxhQUFhLFVBQVUsS0FBSyxXQUFXLFNBQVM7QUFBQSxNQUU1RDtBQUNBLFlBQU0sUUFBUSxDQUFDLFNBQXdCO0FBQ3JDLFlBQ0VBLElBQUcsaUJBQWlCLElBQUksTUFDdkJBLElBQUcsMkJBQTJCLEtBQUssVUFBVSxLQUM1Q0EsSUFBRywwQkFBMEIsS0FBSyxVQUFVLE1BQzlDLG1CQUFtQixLQUFLLFdBQVcsVUFBVSxHQUM3QztBQUNBLGdCQUFNLFNBQVNBLElBQUcsMkJBQTJCLEtBQUssVUFBVSxJQUN4RCxLQUFLLFdBQVcsS0FBSyxPQUNyQkEsSUFBRyxnQkFBZ0IsS0FBSyxXQUFXLGtCQUFrQixJQUNuRCxLQUFLLFdBQVcsbUJBQW1CLE9BQ25DO0FBQ04sZ0JBQU0sV0FBVyxzQkFBc0IsSUFBSSxNQUFNO0FBQ2pELGdCQUFNLFdBQVcsS0FBSyxVQUFVLENBQUM7QUFDakMsZ0JBQU0sU0FDSixLQUFLLFVBQVUsV0FBVyxLQUMxQixjQUFjLElBQUksTUFBTSxNQUN2QixpQkFBaUIsUUFBUSxLQUFLLG1CQUFtQixRQUFRO0FBQzVELGdCQUFNLFVBQ0osS0FBSyxVQUFVLFdBQVcsSUFDdEIscUJBQXFCLFFBQVEsUUFBUSxJQUNyQztBQUNOLGNBQ0UsY0FBYyxJQUFJLE1BQU0sTUFDdkIsS0FBSyxVQUFVLFNBQVMsS0FDdEIsQ0FBQyxZQUFZLEtBQUssVUFBVSxXQUFXLEtBQ3ZDLEtBQUssVUFBVSxXQUFXLEtBQ3pCLG9CQUFvQixVQUFVLFFBQVEsS0FDeEMsVUFDQSxZQUFZLFNBQ2Q7QUFDQSxrQkFBTSxFQUFFLE1BQU0sVUFBVSxJQUFJLE9BQU87QUFBQSxjQUNqQyxLQUFLLFNBQVMsTUFBTTtBQUFBLFlBQ3RCO0FBQ0Esa0JBQU0sVUFDSixXQUFXLFdBQ1AsaUJBQ0EsV0FBVyxXQUNULGFBQ0EsV0FDRSx5Q0FDQTtBQUNWLGtCQUFNLFNBQVMsVUFDWCxtQ0FBbUMsT0FBTyxLQUMxQyxTQUNFLDRGQUNBO0FBQ04sa0JBQU0sSUFBSTtBQUFBLGNBQ1IsR0FBRyxJQUFJLElBQUksT0FBTyxDQUFDLElBQUksWUFBWSxDQUFDLG9CQUFvQixNQUFNLGFBQWEsTUFBTSxJQUFJLE9BQU8sSUFBSSxXQUFXLG9CQUFvQixFQUFFLEtBQUssTUFBTTtBQUFBLFlBQzlJO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFDQSxRQUFBQSxJQUFHLGFBQWEsTUFBTSxLQUFLO0FBQUEsTUFDN0I7QUFDQSxZQUFNLE1BQU07QUFDWixhQUFPO0FBQUEsSUFDVDtBQUFBLEVBQ0Y7QUFDRjs7O0FDaE5BLFNBQVMsYUFBeUM7QUFFbEQsU0FBUyxXQUFXLE9BQXVCO0FBQ3pDLFNBQU8sTUFBTSxRQUFRLE1BQU0sT0FBTyxFQUFFLFFBQVEsTUFBTSxNQUFNLEVBQUUsUUFBUSxNQUFNLE1BQU0sRUFDM0UsUUFBUSxNQUFNLFFBQVEsRUFBRSxRQUFRLE1BQU0sT0FBTyxFQUFFLFFBQVEsTUFBTSxPQUFPO0FBQ3pFO0FBRU8sU0FBUywyQkFBbUM7QUFDakQsU0FBTztBQUFBLElBQ0wsTUFBTTtBQUFBLElBQ04sb0JBQW9CO0FBQUEsTUFDbEIsT0FBTztBQUFBLE1BQ1AsUUFBUSxNQUFNO0FBS1osZUFBTyxLQUFLO0FBQUEsVUFBUTtBQUFBLFVBQTRDLENBQUMsR0FBRyxRQUNsRSxXQUFXLFFBQVEsSUFBSSxZQUFZLEdBQUcsRUFBRSxLQUFLLEVBQUU7QUFBQSxRQUNqRDtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUNGO0FBRUEsSUFBTSxTQUFTLG9CQUFJLElBQUk7QUFBQSxFQUFDO0FBQUEsRUFBUztBQUFBLEVBQWU7QUFBQSxFQUFZO0FBQUEsRUFBa0I7QUFBQSxFQUM1RTtBQUFBLEVBQWlCO0FBQUEsRUFBdUI7QUFBQSxFQUFpQjtBQUFBLEVBQWdCO0FBQWMsQ0FBQztBQUMxRixJQUFNLGFBQWEsb0JBQUksSUFBSSxDQUFDLFlBQVksZUFBZSxDQUFDO0FBQ3hELElBQU0sU0FBUztBQUdmLFNBQVMsU0FBUyxPQUF3QjtBQUN4QyxTQUFPLDhGQUE4RixLQUFLLEtBQUs7QUFDakg7QUFFTyxTQUFTLHFCQUFxQixNQUFzQjtBQUN6RCxRQUFNLGFBQXVCLENBQUM7QUFDOUIsUUFBTSxXQUFXLE1BQU0sTUFBTSxFQUFFLHdCQUF3QixNQUFNLGFBQWEsT0FBTztBQUMvRSxRQUFJLE1BQU0sU0FBUyxzQkFBdUIsWUFBVyxLQUFLLE1BQU0sV0FBVztBQUFBLEVBQzdFLEVBQUUsQ0FBQztBQUNILFFBQU0sWUFBWSxDQUFDLFNBQWtGLGFBQWE7QUFDbEgsUUFBTSxPQUFPLFNBQVMsV0FBVyxLQUFLLENBQUMsU0FBUyxVQUFVLElBQUksS0FBSyxLQUFLLFlBQVksTUFBTTtBQUMxRixRQUFNLE9BQU8sUUFBUSxVQUFVLElBQUksSUFBSSxLQUFLLFdBQVcsS0FBSyxDQUFDLFNBQVMsVUFBVSxJQUFJLEtBQUssS0FBSyxZQUFZLE1BQU0sSUFBSTtBQUNwSCxNQUFJLENBQUMsUUFBUSxDQUFDLFVBQVUsSUFBSSxLQUFLLENBQUMsS0FBSyxvQkFBb0IsT0FBUSxRQUFPO0FBQzFFLFFBQU0sWUFBWSxLQUFLLG1CQUFtQjtBQUMxQyxRQUFNLFVBQVUsS0FBSyxtQkFBbUIsT0FBTztBQUMvQyxRQUFNLFNBQVMsb0JBQUksSUFDbUI7QUFDdEMsTUFBSSxZQUFZO0FBQ2hCLGFBQVcsV0FBVyxLQUFLLFdBQVcsT0FBTyxTQUFTLEdBQUc7QUFDdkQsUUFBSSxDQUFDLENBQUMsU0FBUyxNQUFNLEVBQUUsU0FBUyxRQUFRLE9BQU8sRUFBRztBQUNsRCxVQUFNLFdBQVcsUUFBUTtBQUN6QixRQUFJLENBQUMsWUFBWSxTQUFTLGNBQWMsYUFBYSxTQUFTLFlBQVksUUFBUyxRQUFPO0FBQzFGLFVBQU0sUUFBUSxJQUFJLElBQUksUUFBUSxNQUFNLElBQUksQ0FBQyxFQUFFLE1BQU0sTUFBTSxNQUFNLENBQUMsTUFBTSxLQUFLLENBQUMsQ0FBQztBQUMzRSxVQUFNLFVBQVUsUUFBUSxZQUFZO0FBQ3BDLFVBQU0sYUFBYSxDQUFDLFFBQVEsVUFBVSxFQUFFLE9BQU8sQ0FBQyxTQUFTLE1BQU0sSUFBSSxJQUFJLENBQUM7QUFDeEUsUUFBSyxDQUFDLFdBQVcsV0FBVyxTQUFTLEtBQU0sV0FBVyxLQUFLLENBQUMsV0FDMUQsVUFBVSxTQUFTLGVBQWUsVUFBVSxTQUFTLFVBQVUsYUFBYSxTQUFTLFVBQVUsR0FBRztBQUNsRyxrQkFBWTtBQUNaO0FBQUEsSUFDRjtBQUNBLFVBQU0sTUFBTSxVQUFVLFdBQVcsTUFBTSxJQUFJLFdBQVcsQ0FBQyxDQUFDLEtBQUssSUFBSSxZQUFZO0FBRTdFLFFBQUksQ0FBQyxPQUFPLElBQUksR0FBRyxLQUFNLENBQUMsV0FBVyxRQUFRLFFBQVU7QUFDdkQsVUFBTSxRQUFRLE9BQU8sSUFBSSxHQUFHLEtBQUssQ0FBQztBQUNsQyxVQUFNLEtBQUs7QUFBQSxNQUFFLE9BQU8sU0FBUztBQUFBLE1BQWEsS0FBSyxTQUFTO0FBQUEsTUFDdEQsVUFBVSxNQUFNLElBQUksTUFBTSxLQUFLLElBQUksWUFBWSxNQUFNO0FBQUEsTUFDckQsT0FBTyxVQUFVLFFBQVEsV0FBVyxJQUFJLENBQUMsU0FBUyxXQUFXLE9BQU8sS0FBSyxRQUFRLEVBQUUsRUFBRSxLQUFLLEVBQUUsSUFDeEYsTUFBTSxJQUFJLFNBQVMsS0FBSztBQUFBLE1BQUksUUFBUSxNQUFNLElBQUksU0FBUyxTQUFTO0FBQUEsSUFBRSxDQUFDO0FBQ3pFLFdBQU8sSUFBSSxLQUFLLEtBQUs7QUFBQSxFQUN2QjtBQUNBLFFBQU0sV0FBNkMsQ0FBQztBQUNwRCxhQUFXLENBQUMsS0FBSyxLQUFLLEtBQUssUUFBUTtBQUNqQyxVQUFNLE9BQU8sTUFBTSxPQUFPLENBQUMsU0FBUyxDQUFDLEtBQUssV0FBVyxTQUFTLEtBQUssS0FBSyxDQUFDO0FBQ3pFLFFBQUksV0FBVztBQUNiLFVBQUksS0FBSyxPQUFRLFVBQVMsS0FBSyxHQUFHLE1BQU0sT0FBTyxDQUFDLFNBQVMsS0FBSyxPQUFPLENBQUM7QUFDdEU7QUFBQSxJQUNGO0FBQ0EsVUFBTSxVQUFVLE1BQU0sT0FBTyxDQUFDLFNBQVMsS0FBSyxPQUFPO0FBQ25ELFVBQU0sV0FBVyxRQUFRLE9BQU8sQ0FBQyxTQUFTLFNBQVMsS0FBSyxLQUFLLENBQUM7QUFHOUQsVUFBTSxXQUFXLFNBQVMsS0FBSyxDQUFDLFNBQVMsS0FBSyxNQUFNLEtBQUssU0FBUyxDQUFDLEtBQzlELFFBQVEsS0FBSyxDQUFDLFNBQVMsS0FBSyxNQUFNLEtBQUssUUFBUSxDQUFDO0FBQ3JELFVBQU0sT0FBTyxLQUFLLFNBQVUsV0FBVyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUssTUFBTSxHQUFHLENBQUMsSUFDcEUsV0FBVyxDQUFDLFFBQVEsSUFBSSxNQUFNLE9BQU8sQ0FBQyxTQUFTLENBQUMsS0FBSyxPQUFPO0FBQ2hFLGFBQVMsS0FBSyxHQUFHLE1BQU0sT0FBTyxDQUFDLFNBQVMsQ0FBQyxLQUFLLFNBQVMsSUFBSSxDQUFDLENBQUM7QUFBQSxFQUMvRDtBQUVBLGFBQVcsRUFBRSxPQUFPLElBQUksS0FBSyxTQUFTLEtBQUssQ0FBQyxHQUFHLE1BQU0sRUFBRSxRQUFRLEVBQUUsS0FBSyxHQUFHO0FBQ3ZFLFdBQU8sS0FBSyxNQUFNLEdBQUcsS0FBSyxJQUFJLEtBQUssTUFBTSxHQUFHO0FBQUEsRUFDOUM7QUFDQSxTQUFPO0FBQ1Q7QUFFTyxTQUFTLGVBQXVCO0FBQ3JDLFNBQU87QUFBQSxJQUNMLE1BQU07QUFBQSxJQUNOLE9BQU87QUFBQSxJQUNQLFNBQVM7QUFBQSxJQUNULGVBQWUsR0FBRyxRQUFRO0FBQ3hCLGlCQUFXLENBQUMsVUFBVSxLQUFLLEtBQUssT0FBTyxRQUFRLE1BQU0sR0FBRztBQUN0RCxZQUFJLFNBQVMsU0FBUyxPQUFPLEtBQUssTUFBTSxTQUFTLFdBQVcsT0FBTyxNQUFNLFdBQVcsVUFBVTtBQUM1RixnQkFBTSxTQUFTLHFCQUFxQixNQUFNLE1BQU07QUFBQSxRQUNsRDtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUNGOzs7QU43R0EsSUFBTSxtQ0FBbUM7QUFjekMsUUFBUSxJQUFJLG1CQUFtQixRQUFRLElBQUksa0JBQWtCO0FBQzdELFFBQVEsSUFBSSx5QkFBeUIsUUFBUSxJQUFJLHdCQUF3QjtBQUN6RSxRQUFRLElBQUksc0JBQXNCLFFBQVEsSUFBSSxxQkFBcUI7QUFFbkUsU0FBUyxvQkFBb0I7QUFDM0IsTUFBSSxTQUFTRSxNQUFLLFFBQVEsa0NBQVcsTUFBTTtBQUUzQyxTQUFPO0FBQUEsSUFDTCxNQUFNO0FBQUEsSUFDTixlQUFlLFFBQVE7QUFDckIsZUFBU0EsTUFBSyxRQUFRLE9BQU8sTUFBTSxPQUFPLE1BQU0sTUFBTTtBQUFBLElBQ3hEO0FBQUEsSUFDQSxjQUFjO0FBQ1osTUFBQUMsSUFBRyxVQUFVLFFBQVEsRUFBRSxXQUFXLEtBQUssQ0FBQztBQUFBLElBQzFDO0FBQUEsRUFDRjtBQUNGO0FBR0EsSUFBTyxzQkFBUSxhQUFhLENBQUMsRUFBRSxRQUFRLE1BQU07QUFDM0MsUUFBTSxzQkFBc0IsWUFBWSxVQUFVLGNBQWMsSUFBSSxDQUFDO0FBRXJFLFNBQU87QUFBQSxJQUNMLFNBQVM7QUFBQSxNQUNQLHlCQUF5QjtBQUFBLE1BQ3pCLGtCQUFrQjtBQUFBLFFBQ2hCLFFBQVE7QUFBQTtBQUFBLE1BQ1YsQ0FBQztBQUFBLE1BQ0Qsd0JBQXdCRCxNQUFLLFFBQVEsa0NBQVcsS0FBSyxDQUFDO0FBQUEsTUFDdEQsY0FBYztBQUFBLE1BQ2QsTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sa0JBQWtCO0FBQUEsTUFDbEIsUUFBUTtBQUFBLFFBQ04sVUFBVTtBQUFBLFFBQ1YsU0FBUyxrQkFBa0I7QUFBQSxRQUMzQixVQUFVO0FBQUEsUUFDVixtQkFBbUI7QUFBQSxNQUNyQixDQUFDO0FBQUEsTUFDRCxHQUFJLG9CQUFvQixTQUFTLElBQzdCLG9CQUFvQjtBQUFBLFFBQ2xCLGNBQWM7QUFBQSxRQUNkLGlCQUFpQkEsTUFBSyxRQUFRLGtDQUFXLG9CQUFvQjtBQUFBLFFBQzdELDJCQUEyQjtBQUFBLE1BQzdCLENBQUMsSUFDRCxDQUFDO0FBQUEsTUFDTCxhQUFhO0FBQUEsSUFDZjtBQUFBLElBQ0EsU0FBUztBQUFBLE1BQ1AsT0FBTztBQUFBLFFBQ0wsS0FBS0EsTUFBSyxRQUFRLGtDQUFXLE9BQU87QUFBQSxNQUN0QztBQUFBLElBQ0Y7QUFBQSxJQUNBLFFBQVE7QUFBQSxNQUNOLE1BQU07QUFBQTtBQUFBLE1BQ04sTUFBTSxTQUFTLFFBQVEsSUFBSSxhQUFhLE1BQU07QUFBQSxNQUM5QyxPQUFPO0FBQUEsUUFDTCxRQUFRO0FBQUEsVUFDTixRQUFRLG9CQUFvQixRQUFRLElBQUksZ0JBQWdCLE1BQU07QUFBQSxVQUM5RCxjQUFjO0FBQUEsUUFDaEI7QUFBQSxNQUNGO0FBQUEsTUFDQSxPQUFPLEVBQUUsWUFBWSxNQUFNLFVBQVUsSUFBSTtBQUFBLElBQzNDO0FBQUEsSUFDQSxPQUFPO0FBQUEsTUFDTCxlQUFlO0FBQUEsUUFDYixRQUFRO0FBQUEsVUFDTixjQUFjO0FBQUE7QUFBQSxZQUVaLGdCQUFnQixDQUFDLFNBQVMsV0FBVztBQUFBLFlBQ3JDLGlCQUFpQixDQUFDLGtCQUFrQjtBQUFBLFlBQ3BDLGFBQWE7QUFBQSxjQUNYO0FBQUEsY0FDQTtBQUFBLGNBQ0E7QUFBQSxjQUNBO0FBQUEsY0FDQTtBQUFBLGNBQ0E7QUFBQSxjQUNBO0FBQUEsY0FDQTtBQUFBLGNBQ0E7QUFBQSxjQUNBO0FBQUEsY0FDQTtBQUFBLGNBQ0E7QUFBQSxjQUNBO0FBQUEsY0FDQTtBQUFBLGNBQ0E7QUFBQSxjQUNBO0FBQUEsY0FDQTtBQUFBLGNBQ0E7QUFBQSxjQUNBO0FBQUEsY0FDQTtBQUFBLGNBQ0E7QUFBQSxjQUNBO0FBQUEsY0FDQTtBQUFBLGNBQ0E7QUFBQSxjQUNBO0FBQUEsY0FDQTtBQUFBLGNBQ0E7QUFBQSxZQUNGO0FBQUEsWUFDQSxlQUFlLENBQUMsbUJBQW1CLHVCQUF1QixLQUFLO0FBQUEsWUFDL0QsZ0JBQWdCO0FBQUEsY0FDZDtBQUFBLGNBQ0E7QUFBQSxjQUNBO0FBQUEsY0FDQTtBQUFBLGNBQ0E7QUFBQSxjQUNBO0FBQUEsWUFDRjtBQUFBLFlBQ0EsZ0JBQWdCLENBQUMsdUJBQXVCO0FBQUEsVUFDMUM7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLE1BQ0EsdUJBQXVCO0FBQUEsSUFDekI7QUFBQSxFQUNGO0FBQ0YsQ0FBQzsiLAogICJuYW1lcyI6IFsiZnMiLCAicGF0aCIsICJwYXRoIiwgIl9fZGlybmFtZSIsICJwYXRoIiwgImZzIiwgInBhdGgiLCAicGF0aCIsICJmcyIsICJ0cyIsICJub3JtYWxpemVQYXRoIiwgInRzIiwgIm5vcm1hbGl6ZVBhdGgiLCAicGF0aCIsICJmcyJdCn0K
