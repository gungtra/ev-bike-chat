import type { SearchResult } from '../../../shared/bike';

/** Reads a tool result. A tool error or any other text gives null, and the page keeps what it showed. */
export function readSearchResult(text: string): SearchResult | null {
  try {
    const value = JSON.parse(text) as Partial<SearchResult> | null;
    return value && Array.isArray(value.bikes) && typeof value.total === 'number' && value.search ? (value as SearchResult) : null;
  } catch {
    return null;
  }
}
