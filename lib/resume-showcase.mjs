/* The web résumé's Projects and Case Studies, read from builds.json so the résumé never keeps a second copy that drifts.
   Only the "main" group is read: the "other" group (Jobscan, Quant Radar) never reaches the résumé.
   Projects: every main-group tool, in builds.json order.
   Case studies: every main-group study, newest first by `published` (ties keep file order), as the landing page orders them.
   Each study is titled by its page's <h1>, passed in as `titles` (href -> title), and split at its first colon into
   `main` and `sub` (the page shows them on two lines). */

export function buildResumeShowcase(builds, titles = {}) {
  const pairs = builds.filter((b) => b.group === 'main').flatMap((b) => b.pairs.map((p) => ({ build: b, ...p })));

  const projects = pairs.map((p) => {
    if (!p.tool.open) throw new Error(`résumé: tool "${p.tool.name}" has no link`);
    return { name: p.tool.name, href: p.tool.open, eyebrow: p.build.name, drawing: p.tool.drawing };
  });

  const caseStudies = pairs
    .filter((p) => p.caseStudy && p.caseStudy.href)
    .map((p, i) => {
      const c = p.caseStudy;
      const title = titles[c.href];
      if (!title) throw new Error(`résumé: no page title for case study ${c.href}`);
      const at = title.indexOf(':');
      const main = at < 0 ? title : title.slice(0, at).trim();
      const sub = at < 0 ? '' : title.slice(at + 1).trim();
      return { title, main, sub, href: c.href, published: c.published || '', eyebrow: p.build.name, drawing: p.tool.drawing, toolName: p.tool.name, i };
    })
    .sort((a, b) => (a.published === b.published ? a.i - b.i : a.published < b.published ? 1 : -1));

  return { projects, caseStudies };
}
