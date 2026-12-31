import {
  closeSync, mkdirSync, openSync, readdirSync, renameSync, rmdirSync, statSync, writeSync,
} from 'node:fs';
import { basename, dirname } from 'node:path/posix';
import { VerificationError } from './errors.ts';
import type { Rename } from './plan.ts';

/** Applies renames on disk, logging each one for undo and verifying it. */
export class Renamer {
  readonly logPath = `track-delimiter-undo-${timestamp()}.tsv`;

  apply(renames: readonly Rename[]): void {
    const log = openSync(this.logPath, 'wx');
    try {
      for (const [before, after] of renames) {
        const size = sizeOf(before);
        mkdirSync(dirname(after), { recursive: true });
        renameSync(before, after);
        writeSync(log, `${after}\t${before}\n`);
        if (sizeOf(after) !== size) throw new VerificationError(`\`${after}\` changed while it was renamed`);
      }
    } finally {
      closeSync(log);
    }
  }

  /** Removes the `DiscN/` folders that undoing the renames left empty. */
  removeEmptyDiscs(renames: readonly Rename[]): void {
    for (const folder of new Set(renames.map(([before]) => dirname(before)))) {
      if (!/^Disc\d+$/.test(basename(folder))) continue;
      if (!statSync(folder, { throwIfNoEntry: false })?.isDirectory()) continue;

      if (readdirSync(folder).length === 0) rmdirSync(folder);
    }
  }
}

function sizeOf(path: string): number | undefined {
  const stat = statSync(path);
  return stat.isDirectory() ? undefined : stat.size;
}

/** The local time down to the microsecond, such as `20261231-235959-123456`. */
function timestamp(): string {
  const milliseconds = performance.timeOrigin + performance.now();
  const now = new Date(milliseconds);
  const pad = (...numbers: number[]): string => numbers.map((number) => String(number).padStart(2, '0')).join('');
  const microseconds = String(Math.floor((milliseconds % 1000) * 1000)).padStart(6, '0');
  return [
    `${now.getFullYear()}${pad(now.getMonth() + 1, now.getDate())}`,
    pad(now.getHours(), now.getMinutes(), now.getSeconds()),
    microseconds,
  ].join('-');
}
