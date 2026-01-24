import { build as esbuild } from "esbuild";
import { build as viteBuild } from "vite";
import { rm, readFile } from "fs/promises";

// server deps to bundle to reduce openat(2) syscalls
// which helps cold start times
const allowlist = [
  "@google/generative-ai",
  "axios",
  "connect-pg-simple",
  "cors",
  "date-fns",
  "drizzle-orm",
  "drizzle-zod",
  "express",
  "express-rate-limit",
  "express-session",
  "jsonwebtoken",
  "memorystore",
  "multer",
  "nanoid",
  "nodemailer",
  "openai",
  "passport",
  "passport-local",
  "pg",
  "stripe",
  "uuid",
  "ws",
  "xlsx",
  "zod",
  "zod-validation-error",
];

async function buildAll() {
  await rm("dist", { recursive: true, force: true });

  console.log("building client...");
  await viteBuild();
  
  // Copy built client files to dist/public for server to serve
  const fs = await import('fs');
  const path = await import('path');
  
  // Helper function to recursively copy directories
  const copyDir = async (src: string, dest: string) => {
    await fs.default.promises.mkdir(dest, { recursive: true });
    const entries = await fs.default.promises.readdir(src, { withFileTypes: true });
    
    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);
      
      if (entry.isDirectory()) {
        await copyDir(srcPath, destPath);
      } else {
        await fs.default.promises.copyFile(srcPath, destPath);
      }
    }
  };
  
  const clientDist = path.join(process.cwd(), 'client', 'dist');
  const serverPublicDist = path.join(process.cwd(), 'dist', 'public');
  
  // Create dist/public directory and copy client build there
  await fs.default.promises.mkdir(serverPublicDist, { recursive: true });
  
  if (fs.default.existsSync(clientDist)) {
    const files = await fs.default.promises.readdir(clientDist);
    for (const file of files) {
      const sourcePath = path.join(clientDist, file);
      const targetPath = path.join(serverPublicDist, file);
      const stat = await fs.default.promises.stat(sourcePath);
      
      if (stat.isDirectory()) {
        // Recursively copy directory
        await copyDir(sourcePath, targetPath);
      } else {
        await fs.default.promises.copyFile(sourcePath, targetPath);
      }
    }
  }

  console.log("building server...");
  const pkg = JSON.parse(await readFile("package.json", "utf-8"));
  const allDeps = [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ];
  const externals = allDeps.filter((dep) => !allowlist.includes(dep));

  await esbuild({
    entryPoints: ["server/index.ts"],
    platform: "node",
    bundle: true,
    format: "cjs",
    outfile: "dist/index.cjs",
    define: {
      "process.env.NODE_ENV": '"production"',
    },
    minify: true,
    external: externals,
    logLevel: "info",
  });
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
