import { isUtf8 } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path/posix';
import { InvalidPlanError } from './errors.ts';
import { ancestors, byBytes } from './paths.ts';
import type { TrackName } from './track-name.ts';

export type Rename = readonly [before: string, after: string];

export interface PlanOptions {
  paths: readonly string[];
  trackName: TrackName;
  /** The names to use instead of the current ones, by path. */
  names?: ReadonlyMap<string, string> | undefined;
}

/**
 * Builds the ordered list of `[before, after]` renames: files first, then
 * folders from the deepest, so that every path is still valid at its turn.
 */
export function buildPlan({ paths, trackName, names = new Map() }: PlanOptions): Rename[] {
  const files = paths.map((path): Rename => {
    const [parent, name] = split(path);
    return [path, `${parent}${trackName.file({ filename: names.get(path) ?? name, parent: basename(parent) })}`];
  });
  const folders = foldersOf(paths).map((path): Rename => {
    const [parent, name] = split(path);
    return [path, `${parent}${trackName.folder(names.get(path) ?? name)}`];
  });
  return [...files, ...folders].filter(([before, after]) => before !== after);
}

/** Reads `before<TAB>after` lines. */
export function loadPlan(file: string): Rename[] {
  // One character per byte, so that every line is checked on its own.
  const lines = readFileSync(file, 'latin1').replace(/^\xEF\xBB\xBF/, '').split(/\r?\n/);
  return lines.flatMap((line, index) => {
    if (line === '') return [];

    const rename = parse(Buffer.from(line, 'latin1'));
    if (rename) return [rename];

    throw new InvalidPlanError(
      `${file}:${index + 1}: expected two tab-separated paths inside the current directory`,
    );
  });
}

/**
 * Reads an undo log, whose lines are `after<TAB>before` in the order the
 * renames were made, as the plan that takes them back.
 */
export function loadUndo(file: string): Rename[] {
  return loadPlan(file).reverse();
}

function parse(line: Buffer): Rename | undefined {
  if (!isUtf8(line)) return undefined;

  const [before = '', after = '', ...rest] = line.toString().split('\t');
  if (rest.length > 0 || !inside(before) || !inside(after)) return undefined;

  return [withoutDot(before), withoutDot(after)];
}

function foldersOf(paths: readonly string[]): string[] {
  const depth = (path: string): number => path.split('/').length;
  return [...new Set(paths.flatMap(ancestors))].sort((one, other) => depth(other) - depth(one) || byBytes(one, other));
}

function split(path: string): [parent: string, name: string] {
  const start = path.lastIndexOf('/') + 1;
  return [path.slice(0, start), path.slice(start)];
}

function inside(path: string): boolean {
  return !withoutDot(path).split('/').some((part) => ['', '.', '..'].includes(part)) && !/^[A-Za-z]:[\\/]/.test(path);
}

function withoutDot(path: string): string {
  return path.replace(/^\.\//, '');
}
