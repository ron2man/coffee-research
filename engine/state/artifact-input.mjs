// What a later agent sees of an earlier agent's artifact.
//
// An artifact's `cardChanges` hold the complete text of every knowledge card the agent changed. The
// tick writes those files to knowledge/ when it saves the artifact, and later agents are told to read
// the cards there, so in their input each change keeps its path and summary only. The card text was
// most of a research artifact (76 of 85 KB in one case) and was sent again to every later agent.

/** The artifact as later agents get it: card changes without their file content. */
export function artifactForInput(artifact) {
  if (!artifact || typeof artifact !== 'object' || !Array.isArray(artifact.cardChanges)) return artifact;
  return { ...artifact, cardChanges: artifact.cardChanges.map(({ content, ...rest }) => rest) };
}

/** Every artifact in a { name: artifact } map, as later agents get it. */
export const artifactsForInput = (artifacts) =>
  Object.fromEntries(Object.entries(artifacts).map(([name, artifact]) => [name, artifactForInput(artifact)]));
