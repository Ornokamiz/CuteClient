// Build the CuteClient core Fabric mod with the same JDK used by the client.
import { existsSync, mkdirSync, readdirSync, rmSync, copyFileSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..");
const core = join(repo, "client", "core");
const game = join(repo, "client", "26.3", "game");
const classes = join(core, "build", "classes");
const dist = join(core, "build");
const jarName = "cuteclient-core-0.2.0.jar";

function findJdk() {
  if (process.env.CUTECLIENT_JAVA && existsSync(process.env.CUTECLIENT_JAVA)) {
    return dirname(dirname(process.env.CUTECLIENT_JAVA));
  }
  const root = join(repo, "cache", "jdk");
  if (existsSync(root)) {
    const dirs = readdirSync(root).filter(d => existsSync(join(root, d, "bin", "java.exe")));
    if (dirs.length) return join(root, dirs.sort().reverse()[0]);
  }
  throw new Error("No JDK found in cache/jdk. Run the setup first.");
}

function findOne(dir, suffix) {
  if (!existsSync(dir)) return null;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findOne(full, suffix);
      if (found) return found;
    } else if (entry.name.endsWith(suffix)) {
      return full;
    }
  }
  return null;
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function run(command, args, label) {
  const result = spawnSync(command, args, { stdio: "inherit", windowsHide: true });
  if (result.status !== 0) throw new Error(`${label} failed with exit code ${result.status}`);
}

const jdk = findJdk();
const javac = join(jdk, "bin", "javac.exe");
const jar = join(jdk, "bin", "jar.exe");
const clientJar = join(game, "versions", "26.3", "26.3.jar");
const loaderJar = findOne(join(game, "libraries", "net", "fabricmc", "fabric-loader"), ".jar");
const mixinJar = findOne(join(game, "libraries", "net", "fabricmc", "sponge-mixin"), ".jar");
const slf4jJar = findOne(join(game, "libraries", "org", "slf4j", "slf4j-api"), ".jar");

for (const [label, file] of [["client jar", clientJar], ["fabric loader", loaderJar], ["mixin", mixinJar], ["slf4j", slf4jJar]]) {
  if (!file || !existsSync(file)) throw new Error(`Missing ${label}: ${file}`);
}

rmSync(classes, { recursive: true, force: true });
mkdirSync(classes, { recursive: true });
mkdirSync(dist, { recursive: true });

const sources = walk(join(core, "src", "main", "java")).filter(f => f.endsWith(".java"));
const classpath = [clientJar, loaderJar, mixinJar, slf4jJar].join(";");

console.log(`Compiling ${sources.length} core classes with ${javac}`);
run(javac, ["--release", "17", "-encoding", "UTF-8", "-cp", classpath, "-d", classes, ...sources], "javac");

for (const resource of walk(join(core, "src", "main", "resources"))) {
  const rel = relative(join(core, "src", "main", "resources"), resource);
  const dst = join(classes, rel);
  mkdirSync(dirname(dst), { recursive: true });
  copyFileSync(resource, dst);
}

const output = join(dist, jarName);
rmSync(output, { force: true });
run(jar, ["--create", "--file", output, "-C", classes, "."], "jar");
copyFileSync(output, join(repo, "client", "26.3", "mods", jarName));
const kb = (statSync(output).size / 1024).toFixed(1);
console.log(`CuteClient core built: ${output} (${kb} KB)`);
console.log(`Installed: client/26.3/mods/${jarName}`);
