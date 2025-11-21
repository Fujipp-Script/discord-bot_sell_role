import fs from 'fs/promises';
import path from 'path';


const ensureDir = async (p) => {
try { await fs.mkdir(p, { recursive: true }); } catch {}
};


export async function readJSON(file, fallback) {
try {
const data = await fs.readFile(file, 'utf8');
return JSON.parse(data);
} catch {
if (fallback !== undefined) {
await ensureDir(path.dirname(file));
await fs.writeFile(file, JSON.stringify(fallback, null, 2));
return fallback;
}
throw new Error(`Cannot read ${file}`);
}
}


export async function writeJSON(file, obj) {
await ensureDir(path.dirname(file));
const tmp = file + '.tmp';
await fs.writeFile(tmp, JSON.stringify(obj, null, 2));
await fs.rename(tmp, file);
}