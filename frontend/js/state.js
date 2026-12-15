/*
 * Small shared state of the frontend (kept in memory, nothing hard-coded):
 * the text typed into the search box in the top bar.
 */
export const state = {
  searchTerm: ""
};

/* true when any of the given texts contains the search term (case-insensitive) */
export function matchesSearch(...texts) {
  const term = state.searchTerm.trim().toLowerCase();
  if (!term) return true;
  return texts.some(text => String(text ?? "").toLowerCase().includes(term));
}
