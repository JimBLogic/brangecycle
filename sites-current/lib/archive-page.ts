import type {ChangeEvent} from './economics/types';

export const ARCHIVE_PAGE_SIZE = 50;

// Both SSR and the JSON route read one extra public row to detect a next page.
export function archivePage(rows: ChangeEvent[], limit = ARCHIVE_PAGE_SIZE) {
  return {events: rows.slice(0, limit), hasMore: rows.length > limit};
}
