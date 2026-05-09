import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const requiredBaseUrls = [
  "https://docs.tecompanytea.com/introduction",
  "https://docs.tecompanytea.com/story",
  "https://docs.tecompanytea.com/contact",
  "https://docs.tecompanytea.com/products/tea",
  "https://docs.tecompanytea.com/products/snacks",
  "https://docs.tecompanytea.com/products/teaware",
  "https://docs.tecompanytea.com/products/gifts",
  "https://docs.tecompanytea.com/guides/brewing-guide",
  "https://docs.tecompanytea.com/guides/clay-teapot",
  "https://docs.tecompanytea.com/guides/gaiwan",
  "https://docs.tecompanytea.com/guides/hario-simply",
  "https://docs.tecompanytea.com/guides/weck-jar",
  "https://docs.tecompanytea.com/guides/french-press",
  "https://docs.tecompanytea.com/guides/cold-brew",
  "https://docs.tecompanytea.com/guides/no-tools",
];

const priorityTeaSlugs = [
  "oriental-beauty",
  "mount-ali",
  "iron-goddess",
  "frozen-summit",
  "baozhong",
  "da-yu-ling",
  "mount-pyrus",
  "jade-rouge",
  "graceful-hill",
  "buddhas-hand",
];

const categoryPages = [
  "products/tea.mdx",
  "products/snacks.mdx",
  "products/teaware.mdx",
  "products/gifts.mdx",
];

const expectedTeaHandles = [
  "royal-courtesan-gui-fei-oolong",
  "iron-goddess-of-mercy",
  "graceful-hill",
  "aged-frozen-summit",
  "ruby-brew-oolong",
  "oriental-beauty-oolong",
  "baozhong-tea",
  "2028-tea",
  "oriental-beauty-high-grade",
  "frozen-summit-tea",
  "blossom-dearie-tea",
  "alishan-high-mountain-tea",
  "lishan-high-mountain-tea",
  "frozen-summit-grand",
  "buddhas-hand-oolong",
  "buddhas-hand-tea",
  "seaport-oolong",
  "baozhong-vintage",
  "iron-goddess-archetype",
  "emerald-leaf-organic-baozhong-oolong",
  "emerald-leaf-organic-gaba-oolong-tea",
  "emerald-leaf-organic-frozen-summit-oolong",
  "wuyi-roast",
  "wuyi-unroasted",
  "da-yu-ling",
  "red-jade-black-tea",
  "crimson-grace",
  "formosa-assam-taiwanese-black-tea",
  "emerald-leaf-organic-taiwanese-black-tea",
  "batch-8-taiwanese-honeyed-black",
  "canyon-green",
  "white-peony",
  "sanxia-yellow-tea",
  "assam-white-tea",
  "green-vintage",
  "wild-chrysanthemum-herbal-tea",
  "hibiscus-tea-flower",
  "soba",
  "prickly-ash-flower",
  "longan-flower",
  "lemon-ginger",
  "te-sachet-oriental-green-tea",
  "golden-lily-sachet-oolong-tea",
  "oriental-beauty-sachet-oolong-tea",
  "frozen-summit-sachet-oolong-tea",
  "jade-rouge-sachet-black-tea",
  "sachet-sleeves-assortment",
];

const guidePages = [
  "guides/brewing-guide.mdx",
  "guides/clay-teapot.mdx",
  "guides/gaiwan.mdx",
  "guides/hario-simply.mdx",
  "guides/weck-jar.mdx",
  "guides/french-press.mdx",
  "guides/cold-brew.mdx",
  "guides/no-tools.mdx",
];

const failures = [];

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function fail(message) {
  failures.push(message);
}

function stripFrontmatter(content) {
  return content.replace(/^---[\s\S]*?---\s*/, "");
}

function stripMdx(content) {
  return content
    .replace(/^---[\s\S]*?---\s*/g, "")
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\[[^\]]+\]\([^)]+\)/g, " ")
    .replace(/[#*_`>|-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wordCount(content) {
  const text = stripMdx(content);
  return text ? text.split(/\s+/).length : 0;
}

function firstProseBlock(content) {
  const body = stripFrontmatter(content);
  const beforeFirstHeading = body.split(/\n##\s+/)[0];
  return beforeFirstHeading.trim();
}

function jsonLdBlocks(content) {
  const decodeAttribute = (value) =>
    value
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&apos;/g, "'")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">");
  const rawBlocks = [...content.matchAll(/<script\s+type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/g)]
    .map((match) => match[1])
    .filter((block) => !block.trim().startsWith("{`"));
  const jsxBlocks = [
    ...content.matchAll(
      /<script\s+type="application\/ld\+json"\s+dangerouslySetInnerHTML=\{\{\s*__html:\s*JSON\.stringify\(([\s\S]*?)\)\s*\}\}\s*\/>/g,
    ),
  ].map((match) => match[1]);
  const stringChildBlocks = [
    ...content.matchAll(/<script\s+type="application\/ld\+json">\s*\{`([\s\S]*?)`\}\s*<\/script>/g),
  ].map((match) => match[1]);
  const staticChildBlocks = [
    ...content.matchAll(/<script\s+type="application\/ld\+json"\s+children='([^']*)'\s*\/>/g),
  ].map((match) => decodeAttribute(match[1]));
  return [...rawBlocks, ...jsxBlocks, ...stringChildBlocks, ...staticChildBlocks];
}

const llms = read("llms.txt");
if (llms.includes(".md")) {
  fail("llms.txt must not contain .md links");
}
for (const url of requiredBaseUrls) {
  if (!llms.includes(url)) {
    fail(`llms.txt missing ${url}`);
  }
}
for (const slug of priorityTeaSlugs) {
  const url = `https://docs.tecompanytea.com/products/tea/${slug}`;
  if (!llms.includes(url)) {
    fail(`llms.txt missing ${url}`);
  }
}

for (const page of categoryPages) {
  const introWords = wordCount(firstProseBlock(read(page)));
  if (introWords < 200) {
    fail(`${page} intro has ${introWords} words; expected at least 200`);
  }
}

const teaContent = read("products/tea.mdx");
for (const handle of expectedTeaHandles) {
  if (!teaContent.includes(`https://tecompanytea.com/products/${handle}`)) {
    fail(`products/tea.mdx missing Shopify product ${handle}`);
  }
}
for (const field of [
  "**Type:**",
  "**Region:**",
  "**Cultivar:**",
  "**Harvest:**",
  "**Tasting notes:**",
  "**Brewing (gaiwan):**",
  "**Brewing (Western style):**",
]) {
  if (!teaContent.includes(field)) {
    fail(`products/tea.mdx missing structured field ${field}`);
  }
}
for (const requiredText of ["oxidation", "°F", "minute"]) {
  if (!teaContent.toLowerCase().includes(requiredText.toLowerCase())) {
    fail(`products/tea.mdx missing ${requiredText}`);
  }
}
const teaEntries = [...teaContent.matchAll(/^##\s+(.+)$/gm)].map((match, index, matches) => {
  const start = match.index;
  const end = matches[index + 1]?.index ?? teaContent.length;
  return { title: match[1], content: teaContent.slice(start, end) };
});
if (teaEntries.length !== expectedTeaHandles.length) {
  fail(`products/tea.mdx has ${teaEntries.length} structured tea entries; expected ${expectedTeaHandles.length}`);
}
for (const entry of teaEntries) {
  for (const field of [
    "**Type:**",
    "**Region:**",
    "**Cultivar:**",
    "**Harvest:**",
    "**Tasting notes:**",
    "**Brewing (gaiwan):**",
    "**Brewing (Western style):**",
  ]) {
    if (!entry.content.includes(field)) {
      fail(`${entry.title} missing structured field ${field}`);
    }
  }
  for (const pattern of [/oxidation|%/i, /°F/, /minute/i]) {
    if (!pattern.test(entry.content)) {
      fail(`${entry.title} missing ${pattern} in structured entry`);
    }
  }
}

const docsConfig = read("docs.json");
for (const slug of priorityTeaSlugs) {
  const page = `products/tea/${slug}`;
  const file = `${page}.mdx`;
  if (!fs.existsSync(path.join(root, file))) {
    fail(`Missing ${file}`);
  } else {
    const content = read(file);
    const words = wordCount(content);
    if (words < 300 || words > 500) {
      fail(`${file} has ${words} words; expected 300-500`);
    }
    if (!content.includes("type=\"application/ld+json\"")) {
      fail(`${file} missing Article JSON-LD`);
    }
    if (!content.includes("https://tecompanytea.com/products/")) {
      fail(`${file} missing Shopify product link`);
    }
  }
  if (!docsConfig.includes(page)) {
    fail(`docs.json missing navigation page ${page}`);
  }
}
if (!docsConfig.includes("/llms.txt")) {
  fail("docs.json missing navigation link to /llms.txt");
}

for (const page of guidePages) {
  const content = read(page);
  const blocks = jsonLdBlocks(content);
  if (blocks.length === 0) {
    fail(`${page} missing HowTo JSON-LD`);
  }
  for (const block of blocks) {
    try {
      const parsed = JSON.parse(block);
      const entries = parsed["@graph"] ?? [parsed];
      if (!entries.some((entry) => entry["@type"] === "HowTo")) {
        fail(`${page} JSON-LD does not include HowTo`);
      }
    } catch (error) {
      fail(`${page} contains invalid JSON-LD: ${error.message}`);
    }
  }
}

const contactBlocks = jsonLdBlocks(read("contact.mdx"));
if (contactBlocks.length === 0) {
  fail("contact.mdx missing LocalBusiness JSON-LD");
}
for (const block of contactBlocks) {
  try {
    const parsed = JSON.parse(block);
    const entries = parsed["@graph"] ?? [parsed];
    const localBusinesses = entries.filter((entry) => entry["@type"] === "LocalBusiness");
    if (localBusinesses.length < 2) {
      fail("contact.mdx must include two LocalBusiness entries");
    }
  } catch (error) {
    fail(`contact.mdx contains invalid JSON-LD: ${error.message}`);
  }
}

if (failures.length > 0) {
  console.error(`AI visibility validation failed with ${failures.length} issue(s):`);
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log("AI visibility validation passed");
