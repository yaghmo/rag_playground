/**
 * Granite-Docling's DocTags to Markdown, for the cutter (/api/chunk reads headings
 * and tables; blocks separated by blank lines). Tag set from IBM's WebGPU demo
 * (ibm-granite/granite-docling-258M-WebGPU, parser.js), written as Markdown instead of HTML.
 */

const BLOCK = /<([a-z_0-9]+)>([\s\S]*?)<\/\1>/g;
const CELL = /<(ched|rhed|srow|fcel|ecel|lcel|ucel|xcel|nl)>/;

const stripTags = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const cell = (s: string) => stripTags(s).replace(/\|/g, "\\|");

/** OTSL rows end at <nl>. Markdown has no spans, so a spanned cell repeats the text it spans from. */
function table(otsl: string): string {
  const rows: string[][] = [[]];
  const parts = otsl.split(CELL);
  for (let i = 1; i < parts.length; i += 2) {
    const tag = parts[i];
    const row = rows[rows.length - 1];
    if (tag === "nl") {
      rows.push([]);
      continue;
    }
    const col = row.length;
    if (tag === "lcel" || tag === "xcel") row.push(row[col - 1] ?? "");
    else if (tag === "ucel") row.push(rows[rows.length - 2]?.[col] ?? "");
    else row.push(cell(parts[i + 1] ?? ""));
  }
  const body = rows.filter((r) => r.length > 0);
  if (body.length === 0) return "";
  const width = Math.max(...body.map((r) => r.length));
  const line = (r: string[]) => `| ${Array.from({ length: width }, (_, i) => r[i] ?? "").join(" | ")} |`;
  return [line(body[0]), line(Array(width).fill("---")), ...body.slice(1).map(line)].join("\n");
}

function list(content: string, ordered: boolean): string {
  return [...content.matchAll(/<list_item>([\s\S]*?)<\/list_item>/g)]
    .map((m, i) => `${ordered ? `${i + 1}.` : "-"} ${stripTags(m[1]).replace(/^[·-]\s*/, "")}`)
    .join("\n");
}

/** A <caption> inside a table, picture or chart: its text, and the content without it. */
function splitCaption(content: string): [string, string] {
  const m = /<caption>([\s\S]*?)<\/caption>/.exec(content);
  return m ? [stripTags(m[1]), content.replace(m[0], "")] : ["", content];
}

function block(tag: string, content: string): string {
  const header = /^section_header_level_(\d)$/.exec(tag);
  if (header) return `${"#".repeat(Math.min(Number(header[1]) + 1, 6))} ${stripTags(content)}`;
  switch (tag) {
    case "title":
      return `# ${stripTags(content)}`;
    case "page_header":
    case "page_footer":
      return ""; // running headers and page numbers: noise for retrieval
    case "otsl":
    case "table": {
      const [caption, rest] = splitCaption(content);
      return [caption, table(rest)].filter(Boolean).join("\n\n");
    }
    case "unordered_list":
      return list(content, false);
    case "ordered_list":
      return list(content, true);
    case "code":
      return "```\n" + content.replace(/<_.*?_>/, "").replace(/<[^>]+>/g, "").trim() + "\n```";
    case "formula":
      return `$$ ${stripTags(content)} $$`;
    case "picture":
    case "chart": {
      const [caption, rest] = splitCaption(content);
      return [CELL.test(rest) ? table(rest) : "", caption].filter(Boolean).join("\n\n");
    }
    default:
      return stripTags(content); // text, paragraph, caption, footnote, and anything unknown
  }
}

export function doctagsToMarkdown(doctags: string): string {
  const body = doctags
    .replace(/<loc_\d+>/g, "")
    .replace(/<\|end_of_text\|>/g, "")
    .replace(/<\/?(doctag|document)>/g, "");
  return [...body.matchAll(BLOCK)]
    .map((m) => block(m[1], m[2]))
    .filter((s) => s.length > 0)
    .join("\n\n");
}
