// Docusaurus gives the newest line an unversioned route. Also expose its numbered
// URL so historical cross-product links keep their meaning after the next cut.
export function releasedAliases(instances, docsContent, baseUrl) {
  return instances.filter((inst) => inst.kind === 'product' && inst.lines.length > 0).flatMap((inst) => {
    const version = docsContent[inst.id]?.loadedVersions.find((v) => v.versionName === inst.lines[0]);
    const prefix = `${baseUrl}${inst.route}`;
    return (version?.docs ?? []).map((doc) => ({
      path: `${prefix}/${inst.lines[0]}${doc.permalink.slice(prefix.length)}`,
      to: doc.permalink,
    }));
  });
}
