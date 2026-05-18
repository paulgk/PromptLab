/**
 * For each panel, returns the set of lowercased words that appear in that
 * panel's text but in NO other panel's text.
 * Words are matched case-insensitively; sets contain lowercased words.
 */
export function computeUniqueWords(
  panelTexts: Record<string, string>,
): Record<string, Set<string>> {
  const ids = Object.keys(panelTexts)

  // Build a word set per panel (lowercased tokens)
  const wordSets: Record<string, Set<string>> = {}
  for (const id of ids) {
    const set = new Set<string>()
    for (const w of panelTexts[id].toLowerCase().match(/\b\w+\b/g) ?? []) {
      set.add(w)
    }
    wordSets[id] = set
  }

  // For each panel, keep only words absent from ALL other panels
  const result: Record<string, Set<string>> = {}
  for (const id of ids) {
    const unique = new Set<string>()
    for (const word of wordSets[id]) {
      const inAnotherPanel = ids.some(
        other => other !== id && wordSets[other].has(word),
      )
      if (!inAnotherPanel) unique.add(word)
    }
    result[id] = unique
  }
  return result
}
