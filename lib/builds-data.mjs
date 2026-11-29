// Display data for the AI Builds explorer: builds split into the main tabs and the
// "Other projects" menu, in file order. Missing text is null, never placeholder text.

const GROUPS = new Set(['main', 'other']);

export function assertBuilds(builds) {
  const reasons = [];
  const ids = new Set();
  if (!Array.isArray(builds)) reasons.push('builds must be an array');
  for (const [i, b] of (Array.isArray(builds) ? builds : []).entries()) {
    const at = `build ${b?.id ?? i}`;
    if (!b?.id) reasons.push(`${at}: missing id`);
    else if (ids.has(b.id)) reasons.push(`${at}: duplicate id`);
    else ids.add(b.id);
    if (!b?.name) reasons.push(`${at}: missing name`);
    if (!GROUPS.has(b?.group)) reasons.push(`${at}: group must be "main" or "other"`);
    if (!Array.isArray(b?.pairs) || b.pairs.length === 0) {
      reasons.push(`${at}: needs at least one pair`);
      continue;
    }
    for (const [j, p] of b.pairs.entries()) {
      const pat = `${at} pair ${j}`;
      if (!p?.tool?.name) reasons.push(`${pat}: missing tool name`);
      if (!p?.tool?.drawing) reasons.push(`${pat}: missing tool drawing`);
      const open = p?.tool?.open;
      if (open !== null && !(typeof open === 'string' && open.startsWith('https://'))) {
        reasons.push(`${pat}: tool.open must be null or start with https://`);
      }
      if (p?.caseStudy) {
        const href = p.caseStudy.href;
        if (!p.caseStudy.name) reasons.push(`${pat}: missing case-study name`);
        if (href !== null && !(typeof href === 'string' && href.startsWith('/'))) {
          reasons.push(`${pat}: caseStudy.href must be null or start with /`);
        }
      }
    }
  }
  if (reasons.length) throw new Error(`builds data invalid: ${reasons.join('; ')}`);
}

export function buildBuildsData(builds) {
  const all = builds.map((b, index) => ({ ...b, index, slug: b.id }));
  return {
    main: all.filter((b) => b.group === 'main'),
    other: all.filter((b) => b.group === 'other'),
    all,
  };
}
