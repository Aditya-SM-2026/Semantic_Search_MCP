import type {
  IndianKanoonDocument,
  IndianKanoonSearchResult,
} from "../types/indian-kanoon";
import { stripHtml } from "../utils/text";

export class IndianKanoonMapper {
  static map(raw: any): IndianKanoonSearchResult {
    return {
      totalResults: raw.found ?? "0",

      documents: (raw.docs ?? []).map(
        (doc: any): IndianKanoonDocument => ({
          id: doc.tid,
          title: stripHtml(doc.title),
          court: stripHtml(doc.docsource),
          publishDate: doc.publishdate,
          citation: doc.citation,
          headline: stripHtml(doc.headline),
        })
      ),
    };
  }
}