/** The upload's processing log: a line per real step, progress updating its line in place. */
export interface LogLine { key: string; text: string }

const MAX_LINES = 30;

export function pushLog(lines: LogLine[], key: string, text: string): LogLine[] {
  const last = lines[lines.length - 1];
  const next = last?.key === key ? [...lines.slice(0, -1), { key, text }] : [...lines, { key, text }];
  return next.slice(-MAX_LINES);
}
