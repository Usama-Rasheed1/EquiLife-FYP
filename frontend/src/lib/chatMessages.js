/**
 * Adds messages to a list without duplicates and keeps them in order.
 * A saved message replaces the pending copy that has the same clientTempId.
 */
export function mergeMessages(current, incoming) {
  const saved = new Set(incoming.map((m) => m.clientTempId).filter(Boolean));
  const byId = new Map(current.filter((m) => !(m.pending && saved.has(m.id))).map((m) => [m.id, m]));
  incoming.forEach((m) => byId.set(m.id, { ...byId.get(m.id), ...m }));
  return [...byId.values()].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
}
