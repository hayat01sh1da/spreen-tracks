import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OptionParser, ParseError } from '../src/option-parser.ts';

function parse(...argv: string[]): { rest: string[]; seen: string[] } {
  const seen: string[] = [];
  const parser = new OptionParser('Usage: tool [options]')
    .on({
      flag: '--mode MODE', description: 'Mode', handler: (value) => seen.push(`mode ${value}`), values: ['d', 'e'],
    })
    .on({ flag: '--name NAME', description: 'Name', handler: (value) => seen.push(`name ${value}`) })
    .on({ flag: '--yes', description: 'Yes', handler: () => seen.push('yes') })
    .on({ flag: '-h, --help', description: 'Help', handler: () => seen.push('help') });
  return { rest: parser.parse(argv), seen };
}

test('flags and arguments mix in any order', () => {
  assert.deepEqual(parse('a', '--mode', 'e', 'b', '--name=x=y', '--yes', '-h'), {
    rest: ['a', 'b'], seen: ['mode e', 'name x=y', 'yes', 'help'],
  });
});

test('flags can be abbreviated as long as they are unique', () => {
  assert.deepEqual(parse('--mo', 'd').seen, ['mode d']);
  assert.throws(() => parse('--nope'), ParseError);
});

test('arguments after two dashes are no flags', () => {
  assert.deepEqual(parse('--', '--yes'), { rest: ['--yes'], seen: [] });
});

test('unknown flags and values are errors', () => {
  assert.throws(() => parse('--mode', 'a'), { message: 'invalid argument: --mode a' });
  assert.throws(() => parse('--mode'), { message: 'missing argument: --mode' });
  assert.throws(() => parse('-x'), { message: 'invalid option: -x' });
  assert.throws(() => parse('--yes=1'), { message: 'needless argument: --yes=1' });
});

test('the help shows texts between the options', () => {
  const parser = new OptionParser('Usage')
    .separator('\nOne:')
    .on({ flag: '--yes', description: 'Yes', handler: () => undefined })
    .separator('End');

  assert.equal(parser.toString(), `Usage\n\nOne:\n        --yes${' '.repeat(24)}Yes\nEnd\n`);
});
