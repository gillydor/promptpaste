import * as fs from 'fs';
import * as path from 'path';
import matter from 'gray-matter';
import { PromptEntry } from '../shared/types';

/**
 * Load all .md files from the given folder, stripping YAML frontmatter.
 * Skips files that cannot be read as UTF-8.
 */
export function loadPrompts(folder: string): PromptEntry[] {
  if (!folder || !fs.existsSync(folder)) {
    return [];
  }

  const entries: PromptEntry[] = [];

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
      entries.push({
        title: path.basename(file, '.md'),
        body: content.trim(),
        filePath,
      });
    } catch {
      // Skip files that cannot be read (e.g. binary or encoding issues)
      console.warn(`Skipping unreadable file: ${filePath}`);
    }
  }

  return entries;
}
