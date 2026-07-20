export interface IndianKanoonDocument {
  id: number;
  title: string;
  court: string;
  publishDate: string;
  citation?: string;
  headline: string;
}

export interface IndianKanoonSearchResult {
  totalResults: string;
  documents: IndianKanoonDocument[];
}