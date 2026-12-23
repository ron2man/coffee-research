// What a later agent sees of an earlier agent's artifact.
//
// An artifact's `cardChanges` hold the complete text of every knowledge card the agent changed. The
// tick writes those files to knowledge/ when it saves the artifact, and later agents are told to read
// the cards there, so in their input each change keeps its path and summary only. The card text was
// most of a research artifact (76 of 85 KB in one case) and was sent again to every later agent.

/**
 * The artifact as later agents get it: card changes without their file content, and a figure
 * without its SVG (later agents need what it shows, not how it is drawn).
 */
export function artifactForInput(artifact) {
  if (!artifact || typeof artifact !== 'object') return artifact;
  let out = artifact;
  if (Array.isArray(out.cardChanges)) out = { ...out, cardChanges: out.cardChanges.map(({ content, ...rest }) => rest) };
  if (out.figure && typeof out.figure === 'object' && 'svg' in out.figure) {
    const { svg, ...figure } = out.figure;
    out = { ...out, figure };
  }
  return out;
}

/** Every artifact in a { name: artifact } map, as later agents get it. */
export const artifactsForInput = (artifacts) =>
  Object.fromEntries(Object.entries(artifacts).map(([name, artifact]) => [name, artifactForInput(artifact)]));
