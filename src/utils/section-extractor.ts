import type { IndianKanoonDocument } from "../types/indian-kanoon";

/**
 * Regex to match section references in legal text.
 * Matches patterns like:
 *   - Section 467, section 467
 *   - S. 467, S.467
 *   - Sec 467, Sec.467
 *   - Section 66C, Section 66-D
 *   - Optionally followed by IPC/BNS/CrPC/BNSS
 */
const SECTION_REGEX = /(?:Section|S\.|Sec\.?)\s*(\d+[A-Za-z\-]*)/gi;

/**
 * Extracts unique, sorted section numbers from Indian Kanoon document
 * headlines and titles.
 *
 * @param documents - Array of Indian Kanoon documents
 * @returns Deduplicated, sorted array of section strings
 *   e.g. ["Section 302", "Section 420", "Section 467"]
 */
export function extractSectionsFromDocuments(
  documents: IndianKanoonDocument[],
): string[] {
  const sectionSet = new Set<string>();

  for (const doc of documents) {
    const text = `${doc.headline} ${doc.title}`;

    let match: RegExpExecArray | null;

    while ((match = SECTION_REGEX.exec(text)) !== null) {
      const sectionNumber = match[1]!.trim();
      sectionSet.add(`Section ${sectionNumber}`);
    }
  }

  return [...sectionSet].sort((a, b) => {
    // Sort by section number numerically
    const numA = parseInt(a.replace(/\D/g, ""), 10);
    const numB = parseInt(b.replace(/\D/g, ""), 10);
    return numA - numB;
  });
}
