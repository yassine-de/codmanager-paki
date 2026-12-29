export const PAGE_SIZE = 1000; // Supabase's per-request row cap
const PARALLEL_PAGES = 8;

// Loads every row of a paginated query. The first page goes alone (small tables need
// nothing more); the rest are fetched in parallel waves instead of one round trip each.
export async function fetchAllPages<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const get = async (index: number) => {
    const { data, error } = await page(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1);
    if (error) throw error;
    return (data ?? []) as T[];
  };
  const all = await get(0);
  if (all.length < PAGE_SIZE) return all;
  for (let start = 1; ; start += PARALLEL_PAGES) {
    const pages = await Promise.all(Array.from({ length: PARALLEL_PAGES }, (_, i) => get(start + i)));
    for (const rows of pages) {
      all.push(...rows);
      if (rows.length < PAGE_SIZE) return all;
    }
  }
}
