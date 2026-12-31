import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach } from 'node:test';

/** Collects what is written to it. */
export class StringOutput {
  text = '';

  write(text: string): void {
    this.text += text;
  }
}

/** Runs each test in a temporary current directory. */
export function useLibrary(): void {
  const origin = process.cwd();
  let root = '';
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'spreen-tracks-'));
    process.chdir(root);
  });
  afterEach(() => {
    process.chdir(origin);
    rmSync(root, { recursive: true, force: true });
  });
}

/** Creates the files, each holding its own path. */
export function library(...paths: string[]): void {
  for (const path of paths) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, path);
  }
}

/** Runs the function in a library of its own. */
export function withinLibrary(paths: string[], run: () => void): void {
  const origin = process.cwd();
  const root = mkdtempSync(join(tmpdir(), 'spreen-tracks-'));
  process.chdir(root);
  try {
    library(...paths);
    run();
  } finally {
    process.chdir(origin);
    rmSync(root, { recursive: true, force: true });
  }
}

/** Reads the files back as `{ path: path it was created at }`. */
export function tree(): Record<string, string> {
  const files = readdirSync('.', { encoding: 'utf8', recursive: true }).map((path) => path.replaceAll('\\', '/'));
  return Object.fromEntries(
    files.filter((path) => statSync(path).isFile() && !path.endsWith('.tsv')).sort()
      .map((path) => [path, readFileSync(path, 'utf8')]),
  );
}

export function logs(): string[] {
  return readdirSync('.').filter((path) => /^track-delimiter-undo-.*\.tsv$/.test(path)).sort();
}
