import { mkdir, writeFile } from "node:fs/promises";

const SHEET_ID = "1m61NI25P2ONRRb-cDJ1XxS2ZWG2nJqbYUVJQEJDoYSo";
const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;
const response = await fetch(url);

if (!response.ok) throw new Error(`Sheet download failed: ${response.status}`);

await mkdir("data/source", { recursive: true });
await writeFile("data/source/startups.csv", Buffer.from(await response.arrayBuffer()));
console.log("Sheet synced to data/source/startups.csv. Run npm run data next.");
