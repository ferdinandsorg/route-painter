/**
 * Downloads Activeicons line SVGs from Figma MCP asset URLs.
 * Re-run if assets expire (~7 days).
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, "../client/src/assets/activeicons");

const ICON_ASSETS = {
  walk: "https://www.figma.com/api/mcp/asset/8e2ea4b6-8b75-488a-b029-992688840d8f",
  run: "https://www.figma.com/api/mcp/asset/947de29d-c7fc-445d-9e2c-a0c6506befde",
  dancing: "https://www.figma.com/api/mcp/asset/51f48202-c1db-4fb4-8325-c44a384a451c",
  fitness: "https://www.figma.com/api/mcp/asset/c66c65be-3fef-41bc-9691-c461621772f8",
  tree_pose: "https://www.figma.com/api/mcp/asset/155a5e47-954a-40df-aa81-dab2d4a8f032",
  plank_pose: "https://www.figma.com/api/mcp/asset/853f2bd6-8c96-4c12-8e09-0c7e0cb2c00b",
  jump_rope_activity:
    "https://www.figma.com/api/mcp/asset/42d0c5a4-05bf-4c9f-abd8-eed5b6f0658c",
  barbells_01:
    "https://www.figma.com/api/mcp/asset/b0e3fd98-3343-453c-b90b-d0287078feda",
  treadmill_running:
    "https://www.figma.com/api/mcp/asset/ee9c0846-b705-4481-b3a8-3542413b79a5",
  elliptical_training:
    "https://www.figma.com/api/mcp/asset/29b4132c-0978-496d-b2a7-f1606ebbd418",
  rowing_machine:
    "https://www.figma.com/api/mcp/asset/0801697c-c344-4864-b0da-23ac5e540344",
  swimming:
    "https://www.figma.com/api/mcp/asset/527c1301-9f07-4bbe-822f-3e0bd7a0713b",
  sup: "https://www.figma.com/api/mcp/asset/10d47b8d-0d75-4ea1-8c9d-16b18f179151",
  kayaking:
    "https://www.figma.com/api/mcp/asset/749be9e8-0885-42ee-93b2-f17235cfb620",
  surfing:
    "https://www.figma.com/api/mcp/asset/b21263dc-43e1-47cd-b9a3-defe503b84f1",
  sailing:
    "https://www.figma.com/api/mcp/asset/19eda5eb-ce57-480c-a6ac-d44f526859c3",
  hiking:
    "https://www.figma.com/api/mcp/asset/d28dac10-fa13-4bef-b3bf-a6f99609df22",
  biking:
    "https://www.figma.com/api/mcp/asset/8941a87d-4ce7-4558-b07d-ef6b4de936fa",
  skateboarding:
    "https://www.figma.com/api/mcp/asset/ab0f1cc1-4230-49be-83c3-79804ad2d8be",
  rock_climbing:
    "https://www.figma.com/api/mcp/asset/41092117-225c-4b00-8e83-25d2056b1924",
  marathon:
    "https://www.figma.com/api/mcp/asset/283e863c-628b-4d1d-90d0-e087c9ab2d27",
  climbing_stairs:
    "https://www.figma.com/api/mcp/asset/8701dbf2-ad25-429e-8b9c-01b9eecefb5d",
  speed_skating:
    "https://www.figma.com/api/mcp/asset/6576fe1d-332e-4f48-938c-3d1aee5b1f95",
  cross_country_skiing:
    "https://www.figma.com/api/mcp/asset/f3d71584-64f5-4846-9737-4fe9d552654e",
  alpine_skiing:
    "https://www.figma.com/api/mcp/asset/c6f79f12-23f8-4e70-b873-122ef38fd5e9",
  figure_skating:
    "https://www.figma.com/api/mcp/asset/75e80cd9-eaf2-42bd-88fb-990267be4a89",
  freestyle_skiing:
    "https://www.figma.com/api/mcp/asset/b89efa2a-d000-40dd-8d67-8b98ce281a31",
  playing_soccer:
    "https://www.figma.com/api/mcp/asset/b37ea7bc-1e98-4aac-875a-22918eaf464c",
  playing_basketball:
    "https://www.figma.com/api/mcp/asset/4962da2b-3528-431a-8044-0c3181e5110d",
  playing_volleyball:
    "https://www.figma.com/api/mcp/asset/1920af3b-b652-48aa-bc85-8bf90d0a80ea",
  playing_tennis:
    "https://www.figma.com/api/mcp/asset/31025cec-f1a5-4e31-8dcf-804de701e006",
  playing_badminton:
    "https://www.figma.com/api/mcp/asset/06110b2f-d646-466a-b52d-3bc5dd497052",
  playing_baseball:
    "https://www.figma.com/api/mcp/asset/3e443a59-b6ac-446f-9c76-2dfa75d137ee",
  playing_golf:
    "https://www.figma.com/api/mcp/asset/3c864c4d-c91c-4b19-8ce6-b87b990f9118",
  dumbbells:
    "https://www.figma.com/api/mcp/asset/c6788f03-c8f8-4d69-91b2-f1cd221b4e8d",
  table_tennis:
    "https://www.figma.com/api/mcp/asset/8a0ba51a-47a0-4b80-aaa5-041eb19b1efd",
  tennis_racket:
    "https://www.figma.com/api/mcp/asset/bc24cdec-5eee-42d0-b1ed-676633176c9c",
  boat: "https://www.figma.com/api/mcp/asset/4ae1514b-b81f-4fa2-b746-9f0b288f963e",
  bicycle:
    "https://www.figma.com/api/mcp/asset/df20a40b-103b-4098-9c54-4be7940d879f",
};

function normalizeSvg(svg) {
  return svg
    .replace(/preserveAspectRatio="none"/g, 'preserveAspectRatio="xMidYMid meet"')
    .replace(/stroke="var\(--stroke-0,\s*[^"]+\)"/g, 'stroke="currentColor"')
    .replace(/fill="var\(--fill-0,\s*[^"]+\)"/g, 'fill="currentColor"')
    .replace(/stroke="#F2F2F2"/gi, 'stroke="currentColor"')
    .replace(/fill="#F2F2F2"/gi, 'fill="currentColor"')
    .replace(/<svg([^>]*)>/, '<svg$1 class="size-full">');
}

async function downloadIcon(slug, url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download ${slug}: ${response.status}`);
  }
  const svg = normalizeSvg(await response.text());
  await writeFile(path.join(OUT_DIR, `${slug}.svg`), svg, "utf8");
}

await mkdir(OUT_DIR, { recursive: true });

for (const [slug, url] of Object.entries(ICON_ASSETS)) {
  await downloadIcon(slug, url);
  console.log(`saved ${slug}.svg`);
}

console.log(`Downloaded ${Object.keys(ICON_ASSETS).length} icons`);
