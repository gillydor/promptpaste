import * as fs from 'fs';
import * as path from 'path';
import matter from 'gray-matter';
import { PromptEntry } from '../shared/types';

/**
 * Load all .md files from the given folder, stripping YAML frontmatter.
 * Skips files that cannot be read as UTF-8.
 * Marks entries as favourites based on the provided list.
 */
export function loadPrompts(folder: string, favourites: string[] = []): PromptEntry[] {
  if (!folder || !fs.existsSync(folder)) {
    return [];
  }

  const entries: PromptEntry[] = [];
  const favSet = new Set(favourites);

  let files: string[];
  try {
    files = fs.readdirSync(folder).filter((f) => f.endsWith('.md'));
  } catch {
    return [];
  }

  for (const file of files) {
    const filePath = path.join(folder, file);
    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const { content } = matter(raw);
      const title = path.basename(file, '.md');
      entries.push({
        title,
        body: content.trim(),
        filePath,
        isFavourite: favSet.has(title),
      });
    } catch {
      console.warn(`Skipping unreadable file: ${filePath}`);
    }
  }

  return entries;
}
