/**
 * sync-sheets.ts
 *
 * Fetches content from a published Google Spreadsheet (CSV export per sheet)
 * and writes JSON data files consumed by the static React site.
 *
 * IMAGE WORKFLOW
 * ─────────────
 * 1. Artist fills a Google Form: name, photo, artworks (file upload fields).
 * 2. Google Sheets receives one row per submission.  The file-upload column
 *    stores the Google Drive filename (or the filename the admin gives it when
 *    copying to the server).
 * 3. Admin copies images to the web-server under:
 *      /images/<artist-slug>/photo.jpg        ← artist portrait
 *      /images/<artist-slug>/artwork-name.jpg ← each artwork
 * 4. Running this script re-reads the sheet and rebuilds artists.json with
 *    correct imageUrl values.  Rows removed from the sheet are automatically
 *    absent from the JSON — no manual cleanup needed.
 *
 * SPREADSHEET SETUP
 * ─────────────────
 * Publish the sheet: File → Share → Publish to the web → CSV, all sheets.
 *
 * Expected sheet tabs (names are case-sensitive):
 *
 *   artists
 *     id | slug | name | specialty | bio_short | bio_full | photo_filename
 *     slug must match the folder name under /images/ on the server.
 *     If slug is blank it is auto-generated from name (Cyrillic → Latin).
 *
 *   artworks
 *     id | artist_slug | title | filename | year | technique | dimensions
 *     filename is the file name inside /images/<artist_slug>/ on the server.
 *
 *   news
 *     id | slug | title | date | excerpt | body | image_filename
 *
 *   about   (key-value pairs: key | value)
 *   contacts (key-value pairs: key | value)
 *
 * USAGE
 * ─────
 *   SPREADSHEET_ID=<id> pnpm --filter @workspace/scripts run sync-sheets
 *
 * Optional env vars:
 *   IMAGES_BASE=/images   URL prefix for all image paths (default: /images)
 */

import * as fs from "node:fs/promises";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(
  __dirname,
  "../../artifacts/shr-noginsk/public/data"
);

const SPREADSHEET_ID = process.env.SPREADSHEET_ID;
if (!SPREADSHEET_ID) {
  console.error("Error: SPREADSHEET_ID environment variable is required.");
  console.error(
    "Usage: SPREADSHEET_ID=<your-sheet-id> pnpm --filter @workspace/scripts run sync-sheets"
  );
  process.exit(1);
}

const IMAGES_BASE = (process.env.IMAGES_BASE ?? "/images").replace(/\/$/, "");

// ─── Transliteration (Cyrillic → Latin slug) ─────────────────────────────────

const TRANSLIT_MAP: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh",
  з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o",
  п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts",
  ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu",
  я: "ya",
};

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .split("")
    .map((ch) => TRANSLIT_MAP[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// ─── CSV fetch & parse ────────────────────────────────────────────────────────

async function fetchSheet(sheetName: string): Promise<string> {
  const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
  console.log(`  Fetching sheet "${sheetName}"…`);
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(
      `Failed to fetch sheet "${sheetName}": ${resp.status} ${resp.statusText}`
    );
  }
  return resp.text();
}

function parseCsv(csv: string): Record<string, string>[] {
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const parseRow = (line: string): string[] => {
    const result: string[] = [];
    let inQuotes = false;
    let current = "";
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        result.push(current);
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current);
    return result;
  };

  const headers = parseRow(lines[0]);
  return lines.slice(1).map((line) => {
    const values = parseRow(line);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h.trim()] = (values[i] ?? "").trim();
    });
    return row;
  });
}

// ─── Build image URL from filename ───────────────────────────────────────────

/**
 * Returns a full image URL like /images/mikhail-sorokin/zima.jpg
 * Returns "" if filename is blank (image not yet uploaded).
 */
function imageUrl(slug: string, filename: string): string {
  if (!filename) return "";
  return `${IMAGES_BASE}/${slug}/${filename}`;
}

// ─── Sync functions ───────────────────────────────────────────────────────────

async function syncArtists(): Promise<void> {
  const artistsRaw = parseCsv(await fetchSheet("artists"));
  const artworksRaw = parseCsv(await fetchSheet("artworks"));

  // Group artworks by artist_slug
  const artworksBySlug: Record<string, typeof artworksRaw> = {};
  for (const aw of artworksRaw) {
    const slug = aw.artist_slug?.trim();
    if (!slug) continue;
    if (!artworksBySlug[slug]) artworksBySlug[slug] = [];
    artworksBySlug[slug].push(aw);
  }

  const artists = artistsRaw
    .filter((r) => r.name?.trim())
    .map((r, idx) => {
      // Slug: explicit column first, then auto-generated from name
      const slug = r.slug?.trim() || toSlug(r.name.trim());

      return {
        id: r.id?.trim() || String(idx + 1),
        slug,
        name: r.name.trim(),
        specialty: r.specialty?.trim() ?? "",
        bioShort: r.bio_short?.trim() ?? "",
        bioFull: r.bio_full?.trim() ?? "",
        // photo_filename column → /images/<slug>/<filename>
        photoUrl: imageUrl(slug, r.photo_filename?.trim() ?? ""),
        artworks: (artworksBySlug[slug] ?? [])
          // Skip rows with no filename (image not copied to server yet)
          .filter((aw) => aw.filename?.trim() || aw.title?.trim())
          .map((aw, awIdx) => ({
            id: aw.id?.trim() || `${slug}-${awIdx + 1}`,
            title: aw.title?.trim() ?? "",
            // filename column → /images/<slug>/<filename>
            imageUrl: imageUrl(slug, aw.filename?.trim() ?? ""),
            year: aw.year ? parseInt(aw.year, 10) : null,
            technique: aw.technique?.trim() ?? "",
            dimensions: aw.dimensions?.trim() ?? "",
          })),
      };
    });

  await fs.writeFile(
    path.join(OUT_DIR, "artists.json"),
    JSON.stringify(artists, null, 2)
  );
  console.log(
    `  ✓ artists.json — ${artists.length} artists, ${artists.reduce((s, a) => s + a.artworks.length, 0)} artworks`
  );
}

async function syncNews(): Promise<void> {
  const newsRaw = parseCsv(await fetchSheet("news"));

  const news = newsRaw
    .filter((r) => r.title?.trim())
    .map((r, idx) => {
      const slug = r.slug?.trim() || toSlug(r.title.trim());
      return {
        id: r.id?.trim() || String(idx + 1),
        slug,
        title: r.title.trim(),
        date: r.date?.trim() ?? "",
        excerpt: r.excerpt?.trim() ?? "",
        body: r.body?.trim() ?? "",
        // image_filename column → /images/news/<filename>
        imageUrl: r.image_filename?.trim()
          ? `${IMAGES_BASE}/news/${r.image_filename.trim()}`
          : "",
      };
    });

  await fs.writeFile(
    path.join(OUT_DIR, "news.json"),
    JSON.stringify(news, null, 2)
  );
  console.log(`  ✓ news.json — ${news.length} items`);
}

async function syncAbout(): Promise<void> {
  const rows = parseCsv(await fetchSheet("about"));
  const map: Record<string, string> = {};
  for (const r of rows) {
    if (r.key) map[r.key.trim()] = r.value?.trim() ?? "";
  }

  const about = {
    title: map.title ?? "О нас",
    intro: map.intro ?? "",
    history: map.history ?? "",
    mission: map.mission ?? "",
    stats: {
      membersCount: parseInt(map.members_count ?? "0", 10),
      foundedYear: parseInt(map.founded_year ?? "0", 10),
      exhibitionsPerYear: parseInt(map.exhibitions_per_year ?? "0", 10),
    },
  };

  await fs.writeFile(
    path.join(OUT_DIR, "about.json"),
    JSON.stringify(about, null, 2)
  );
  console.log(`  ✓ about.json`);
}

async function syncContacts(): Promise<void> {
  const rows = parseCsv(await fetchSheet("contacts"));
  const map: Record<string, string> = {};
  for (const r of rows) {
    if (r.key) map[r.key.trim()] = r.value?.trim() ?? "";
  }

  const contacts = {
    address: map.address ?? "",
    phone: map.phone ?? "",
    email: map.email ?? "",
    schedule: map.schedule ?? "",
    mapEmbedUrl: map.map_embed_url ?? "",
    socialLinks: {
      vk: map.vk ?? "",
      telegram: map.telegram ?? "",
    },
    galleryAddress: map.gallery_address ?? "",
    gallerySchedule: map.gallery_schedule ?? "",
  };

  await fs.writeFile(
    path.join(OUT_DIR, "contacts.json"),
    JSON.stringify(contacts, null, 2)
  );
  console.log(`  ✓ contacts.json`);
}

// ─── Entry point ──────────────────────────────────────────────────────────────

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  console.log("Syncing from Google Sheets…");
  await Promise.all([syncArtists(), syncNews(), syncAbout(), syncContacts()]);

  console.log("\n✓ All data files written to", OUT_DIR);
  console.log("\nNEXT STEPS:");
  console.log(
    "  1. Copy artist images to the server:  /images/<artist-slug>/<filename>"
  );
  console.log(
    "  2. Copy news images to the server:    /images/news/<filename>"
  );
  console.log(
    "  3. Build the site:  pnpm --filter @workspace/shr-noginsk run build"
  );
  console.log(
    "  4. Deploy dist/ to your VPS (rsync, scp, etc.)"
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
