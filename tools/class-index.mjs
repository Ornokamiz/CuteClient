#!/usr/bin/env node
// Index Java .class files without a JDK: class identity, hierarchy, members and
// (optionally) UTF-8 constants. Usage:
//   node class-index.mjs <classes-dir> <out.json> [--strings]
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, relative, sep, dirname } from "node:path";

const root = process.argv[2];
const outFile = process.argv[3] || "classes.json";
const withStrings = process.argv.includes("--strings");
if (!root) {
  console.error("usage: node class-index.mjs <classes-dir> <out.json> [--strings]");
  process.exit(2);
}

function walk(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (entry.name.endsWith(".class")) acc.push(full);
  }
  return acc;
}

function parseClass(buf) {
  let p = 0;
  const u1 = () => buf[p++];
  const u2 = () => ((buf[p++] << 8) | buf[p++]) >>> 0;
  const u4 = () => ((buf[p++] << 24) | (buf[p++] << 16) | (buf[p++] << 8) | buf[p++]) >>> 0;
  const skip = (n) => { p += n; };
  const magic = u4();
  if (magic !== 0xcafebabe) throw new Error("not a class file");
  const minor = u2(), major = u2();
  const cpCount = u2();
  const cp = new Array(cpCount);
  for (let i = 1; i < cpCount; i++) {
    const tag = u1();
    switch (tag) {
      case 1: { const len = u2(); cp[i] = { tag, value: buf.toString("utf8", p, p + len) }; skip(len); break; }
      case 3: case 4: cp[i] = { tag }; skip(4); break;
      case 5: case 6: cp[i] = { tag }; skip(8); i++; break;
      case 7: cp[i] = { tag, nameIndex: u2() }; break;
      case 8: cp[i] = { tag, stringIndex: u2() }; break;
      case 9: case 10: case 11: cp[i] = { tag, classIndex: u2(), nameTypeIndex: u2() }; break;
      case 12: cp[i] = { tag, nameIndex: u2(), descriptorIndex: u2() }; break;
      case 15: cp[i] = { tag, refKind: u1(), refIndex: u2() }; break;
      case 16: cp[i] = { tag, descriptorIndex: u2() }; break;
      case 17: case 18: cp[i] = { tag, bootstrapIndex: u2(), nameTypeIndex: u2() }; break;
      case 19: case 20: cp[i] = { tag, nameIndex: u2() }; break;
      default: throw new Error(`unknown constant pool tag ${tag} at ${p}`);
    }
  }
  const className = (idx) => {
    if (!idx) return null;
    const c = cp[idx];
    if (!c || c.tag !== 7) return null;
    const u = cp[c.nameIndex];
    return u ? u.value.replace(/\//g, ".") : null;
  };
  const utf8 = (idx) => (cp[idx] && cp[idx].tag === 1 ? cp[idx].value : null);
  const access = u2();
  const thisClass = className(u2());
  const superClass = className(u2());
  const interfaceCount = u2();
  const interfaces = [];
  for (let i = 0; i < interfaceCount; i++) interfaces.push(className(u2()));
  const readMembers = () => {
    const count = u2();
    const members = [];
    for (let i = 0; i < count; i++) {
      const mAccess = u2();
      const name = utf8(u2());
      const desc = utf8(u2());
      const attrCount = u2();
      for (let a = 0; a < attrCount; a++) { u2(); const len = u4(); skip(len); }
      members.push({ name, desc, access: mAccess });
    }
    return members;
  };
  const fields = readMembers();
  const methods = readMembers();
  const strings = [];
  if (withStrings) {
    const seen = new Set();
    for (let i = 1; i < cpCount; i++) {
      if (cp[i] && cp[i].tag === 1) {
        const s = cp[i].value;
        if (s && s.length >= 4 && s.length <= 160 && !seen.has(s)) { seen.add(s); strings.push(s); }
      }
    }
  }
  return { name: thisClass, super: superClass, interfaces, access, major, minor, fields, methods, strings };
}

const files = walk(root);
const classes = [];
const errors = [];
for (const file of files) {
  try {
    const parsed = parseClass(readFileSync(file));
    parsed.path = relative(root, file).split(sep).join("/");
    classes.push(parsed);
  } catch (e) {
    errors.push({ path: relative(root, file), error: String(e) });
  }
}
classes.sort((a, b) => (a.name || "").localeCompare(b.name || ""));

const packages = new Map();
for (const c of classes) {
  const pkg = c.name ? c.name.slice(0, Math.max(0, c.name.lastIndexOf("."))) : "(default)";
  packages.set(pkg, (packages.get(pkg) || 0) + 1);
}
const packageList = [...packages.entries()].sort((a, b) => b[1] - a[1]);
const keywords = ["render", "chunk", "entity", "particle", "light", "thread", "pool", "cache", "profiler", "tick", "mesh", "texture", "shader", "buffer", "alloc", "physics", "collision", "sound", "font", "gui", "network", "packet"];
const keywordCounts = {};
for (const k of keywords) keywordCounts[k] = classes.filter(c => (c.name || "").toLowerCase().includes(k)).length;

const summary = {
  generatedAt: new Date().toISOString(),
  root,
  classCount: classes.length,
  errorCount: errors.length,
  packageCount: packages.size,
  topPackages: packageList.slice(0, 30).map(([name, count]) => ({ name, count })),
  keywordCounts,
  largestClasses: [...classes].sort((a, b) => b.methods.length - a.methods.length).slice(0, 25).map(c => ({ name: c.name, methods: c.methods.length, fields: c.fields.length })),
  errors: errors.slice(0, 20),
};
writeFileSync(outFile, JSON.stringify({ summary, classes }, null, 0));
const summaryFile = outFile.replace(/\.json$/i, ".summary.json");
writeFileSync(summaryFile, JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
