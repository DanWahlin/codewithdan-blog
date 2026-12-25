import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { parse } from 'parse5';

const author = 'https://www.pluralsight.com/authors/dan-wahlin';

function attr(node, name) {
  return node.attrs?.find((a) => a.name === name)?.value;
}
function* elements(node, name) {
  if (attr(node, 'class')?.split(/\s+/).includes(name)) yield node;
  for (const child of node.childNodes ?? []) yield* elements(child, name);
}
function text(node) {
  if (node.nodeName === '#comment') return '';
  return node.value ?? node.childNodes.map(text).join(' ');
}
function field(node, name) {
  const el = elements(node, name).next().value;
  if (!el) throw new Error(`Missing Pluralsight field: ${name}`);
  return text(el).replace(/\s+/g, ' ').trim();
}
export function parseCourses(html) {
  const page = parse(html);
  const expected = Number(field(page, 'cmp-authorstats__content-value'));
  const catalog = new Map();
  for (const card of elements(page, 'cmp-authorcontent__card')) {
    if (field(card, 'cmp-authorcontent__card-type-label') !== 'Course') continue;
    const path = attr(card, 'href');
    if (!/^\/courses\/[a-z0-9-]+$/.test(path)) throw new Error(`Unexpected course path: ${path}`);
    const url = new URL(path, author).href;
    if (catalog.has(url)) continue;
    const title = field(card, 'cmp-authorcontent__card-title');
    const level = field(card, 'cmp-authorcontent__card-level').split(' ').at(-1);
    const duration = field(card, 'cmp-authorcontent__card-duration-label');
    const updated = field(card, 'cmp-authorcontent__updated-date');
    if (
      !title ||
      !['Beginner', 'Intermediate', 'Advanced'].includes(level) ||
      !/^(?:\d+h(?: \d+m)?|\d+m)$/.test(duration) ||
      !/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}$/.test(updated)
    ) {
      throw new Error(`Incomplete listing for ${url}`);
    }
    catalog.set(url, { title, level, duration, updated, url });
  }
  if (!expected || catalog.size !== expected) {
    throw new Error(
      `Found ${catalog.size} courses, expected ${expected}. The existing catalog was not changed.`,
    );
  }
  return [...catalog.values()];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const response = await fetch(author, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`Pluralsight returned HTTP ${response.status}`);
  const courses = parseCourses(await response.text());
  await writeFile(
    new URL('../src/pluralsight.json', import.meta.url),
    JSON.stringify({ author, courses }, null, 2) + '\n',
  );
  console.log(`Updated ${courses.length} Pluralsight courses.`);
}
