export type NoteBlockType =
  "p" | "h1" | "h2" | "h3" | "bullet" | "numbered" | "todo" | "quote" | "code" | "divider";

export interface NoteBlock {
  id: string;
  type: NoteBlockType;
  text: string;
  checked?: boolean;
}

let blockCounter = 0;
export function nextBlockId(): string {
  blockCounter += 1;
  return `blk-${blockCounter}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Parses raw Markdown text into editable Notion-style blocks.
 */
export function parseMarkdownToBlocks(markdown: string): NoteBlock[] {
  const lines = markdown.split(/\r?\n/);
  const blocks: NoteBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";
    if (line.trim().startsWith("```")) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
        codeLines.push(lines[i] ?? "");
        i += 1;
      }
      blocks.push({ id: nextBlockId(), type: "code", text: codeLines.join("\n") });
      i += 1;
      continue;
    }

    if (line.startsWith("### ")) {
      blocks.push({ id: nextBlockId(), type: "h3", text: line.slice(4) });
    } else if (line.startsWith("## ")) {
      blocks.push({ id: nextBlockId(), type: "h2", text: line.slice(3) });
    } else if (line.startsWith("# ")) {
      blocks.push({ id: nextBlockId(), type: "h1", text: line.slice(2) });
    } else if (line.trim() === "---") {
      blocks.push({ id: nextBlockId(), type: "divider", text: "" });
    } else if (line.startsWith("> ")) {
      blocks.push({ id: nextBlockId(), type: "quote", text: line.slice(2) });
    } else if (/^- \[( |x|X)\] /.test(line)) {
      blocks.push({
        id: nextBlockId(),
        type: "todo",
        checked: line[3] === "x" || line[3] === "X",
        text: line.slice(6),
      });
    } else if (/^[-*] /.test(line)) {
      blocks.push({ id: nextBlockId(), type: "bullet", text: line.slice(2) });
    } else if (/^\d+\. /.test(line)) {
      const dotIdx = line.indexOf(". ");
      blocks.push({ id: nextBlockId(), type: "numbered", text: line.slice(dotIdx + 2) });
    } else {
      blocks.push({ id: nextBlockId(), type: "p", text: line });
    }
    i += 1;
  }

  return blocks.length > 0 ? blocks : [{ id: nextBlockId(), type: "p", text: "" }];
}

/**
 * Serializes Notion-style blocks back to clean Markdown.
 */
export function serializeBlocksToMarkdown(blocks: NoteBlock[]): string {
  let numCounter = 0;
  return blocks
    .map((block) => {
      if (block.type !== "numbered") numCounter = 0;
      switch (block.type) {
        case "h1":
          return `# ${block.text}`;
        case "h2":
          return `## ${block.text}`;
        case "h3":
          return `### ${block.text}`;
        case "bullet":
          return `- ${block.text}`;
        case "numbered":
          numCounter += 1;
          return `${numCounter}. ${block.text}`;
        case "todo":
          return `- [${block.checked ? "x" : " "}] ${block.text}`;
        case "quote":
          return `> ${block.text}`;
        case "code":
          return `\`\`\`\n${block.text}\n\`\`\``;
        case "divider":
          return "---";
        default:
          return block.text;
      }
    })
    .join("\n");
}
