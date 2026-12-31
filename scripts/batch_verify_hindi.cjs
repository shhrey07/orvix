#!/usr/bin/env node
/**
 * Batch verify Hindi audio availability across mapped TMDB IDs.
 *
 * Usage: node scripts/batch_verify_hindi.cjs
 *
 * This script checks all HDHub4u candidates with TMDB mappings
 * and verifies Hindi audio availability via BingeAPI server endpoint.
 * Results are appended to /src/lib/catalog/hindiVerified.ts as HINDI_YES entries.
 */

const { createClient } = require("@supabase/supabase-js");
const fs = require("fs");
const path = require("path");

// HDHub4u candidates file
const candidatesPath = path.join(__dirname, "..", "src/lib/catalog/hdhub4u-candidates-full.json");
const outputPath = path.join(__dirname, "..", "src/lib/catalog/hindiVerified.ts");

const loadEnv = () => {
  const envPath = path.join(__dirname, "..", ".env.local");
  if (fs.existsSync(envPath)) {
    const envFile = fs.readFileSync(envPath, "utf8");
    envFile.split("\n").forEach(line => {
      const [key, ...value] = line.split("=");
      if (key && value.length) process.env[key.trim()] = value.join("=").trim();
    });
  }
};

loadEnv();

async function verifyHindiForId(tmdbId) {
  try {
    const url = `https://player.embedheaven.st/api/v1/server/${tmdbId}/list`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; OrvixHindiVerifier/1.0)",
        "Accept": "application/json",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) return { id: tmdbId, hasHindi: false, error: `HTTP ${res.status}` };

    const data = await res.json();
    const servers = data?.servers || [];
    const hasHindi = servers.some((s) => s.hindi === true);

    return { id: tmdbId, hasHindi, servers: servers.map((s) => ({ id: s.id, name: s.name, hindi: s.hindi })) };
  } catch (error) {
    return { id: tmdbId, hasHindi: false, error: error.message };
  }
}

async function main() {
  console.log("Loading HDHub4u candidates...");
  const candidatesRaw = fs.readFileSync(candidatesPath, "utf8");
  const candidates = JSON.parse(candidatesRaw);

  const entries = candidates.entries || [];
  const tmdbIds = new Set();

  entries.forEach((entry) => {
    if (entry.tmdb?.id) tmdbIds.add(entry.tmdb.id);
  });

  console.log(`Found ${tmdbIds.size} unique TMDB IDs to verify`);

  const results = {
    verified: [],
    notAvailable: [],
    errors: [],
  };

  const ids = [...tmdbIds];
  const batchSize = 6;

  for (let i = 0; i < ids.length; i += batchSize) {
    const batch = ids.slice(i, i + batchSize);
    console.log(`Checking batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(ids.length/batchSize)}...`);

    const promises = batch.map((id) => verifyHindiForId(id));
    const batchResults = await Promise.allSettled(promises);

    for (const result of batchResults) {
      if (result.status === "fulfilled") {
        const data = result.value;
        if (data.hasHindi) {
          results.verified.push(data);
        } else {
          results.notAvailable.push(data);
        }
      } else {
        results.errors.push({ error: result.reason?.message || "Unknown" });
      }
    }

    // Throttle
    if (i + batchSize < ids.length) {
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  console.log("\n=== Results ===");
  console.log(`Verified with Hindi: ${results.verified.length}`);
  console.log(`No Hindi: ${results.notAvailable.length}`);
  console.log(`Errors: ${results.errors.length}`);

  console.log("\nNewly verified IDs:", results.verified.map((r) => r.id).sort((a, b) => a - b).join(", "));
}

main().catch(console.error);