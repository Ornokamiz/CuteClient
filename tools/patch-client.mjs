// Compile and run the ASM patcher against the user's own 26.3 client jar.
import { existsSync, mkdirSync, readdirSync, copyFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..");
const game = join(repo, "client", "26.3", "game");
const patcher = join(repo, "client", "patcher");
const classes = join(patcher, "build", "classes");
const outJar = join(repo, "client", "26.3", "patched", "26.3-cuteclient.jar");

function findJdk() {
  const root = join(repo, "cache", "jdk");
  const dirs = readdirSync(root).filter(d => existsSync(join(root, d, "bin", "java.exe")));
  if (!dirs.length) throw new Error("No JDK found in cache/jdk");
  return join(root, dirs.sort().reverse()[0]);
}

function findOne(dir, suffix) {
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

function run(command, args, label) {
  const result = spawnSync(command, args, { stdio: "inherit", windowsHide: true });
  if (result.status !== 0) throw new Error(`${label} failed with exit code ${result.status}`);
}

const jdk = findJdk();
const javac = join(jdk, "bin", "javac.exe");
const java = join(jdk, "bin", "java.exe");
const clientJar = join(game, "versions", "26.3", "26.3.jar");
const asmRoot = join(game, "libraries", "org", "ow2", "asm");
const asmJars = ["asm", "asm-tree", "asm-commons", "asm-util", "asm-analysis"]
  .map(name => findOne(join(asmRoot, name), ".jar"))
  .filter(Boolean);

mkdirSync(classes, { recursive: true });
mkdirSync(dirname(outJar), { recursive: true });
const source = join(patcher, "src", "main", "java", "dev", "cuteclient", "patcher", "CuteClientPatcher.java");
const classpath = asmJars.join(";");
run(javac, ["--release", "17", "-encoding", "UTF-8", "-cp", classpath, "-d", classes, source], "javac patcher");
run(java, ["-cp", [classes, ...asmJars].join(";"), "dev.cuteclient.patcher.CuteClientPatcher", clientJar, outJar], "patcher");
console.log(`Patched jar: ${outJar} (${(statSync(outJar).size / 1024 / 1024).toFixed(1)} MB)`);
