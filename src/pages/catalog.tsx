// The catalog landing page: released CCF plugins and effectors, grouped by kind.
// It renders src/data/catalog.json, which scripts/sync-catalog.mjs writes; edit that script, not
// the data. Each entry links to its own versioned docs instance.
import React, {type ReactNode} from 'react';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Link from '@docusaurus/Link';
import catalog from '@site/src/data/catalog.json';
import Card, {CardGroup} from '@site/src/components/tutorials/Cards';

type CatalogEntry = {
  id: string;
  label: string;
  repo: string;
  route: string;
  version: string;
  line: string;
  description: string;
  policies?: {repo: string; version: string}[];
};

const groups: {label: string; id: string; entries: CatalogEntry[]}[] = [
  {label: 'Plugins', id: 'plugins', entries: catalog.plugins},
  {label: 'Effectors', id: 'effectors', entries: catalog.effectors},
];

function repoName(repo: string): string {
  return repo.split('/')[1];
}

export default function Catalog(): ReactNode {
  return (
    <Layout title="Catalog" description="Released CCF plugins and effectors, with documentation and their newest releases.">
      <div className="container margin-vert--lg">
        <div className="row">
          <aside className="col col--3">
            <nav aria-label="Catalog menu">
              <ul className="menu__list">
                <li className="menu__list-item">
                  <Link className="menu__link menu__link--active" to="/catalog">
                    Catalog
                  </Link>
                  <ul className="menu__list">
                    {groups.map((group) => (
                      <li key={group.id} className="menu__list-item">
                        <Link className="menu__link" to={`#${group.id}`}>{group.label}</Link>
                        <ul className="menu__list">
                          {[...group.entries]
                            .sort((a, b) => a.label.localeCompare(b.label))
                            .map((entry) => (
                              <li key={entry.id} className="menu__list-item">
                                <Link className="menu__link" to={`/${entry.route}`}>
                                  {entry.label}
                                </Link>
                              </li>
                            ))}
                        </ul>
                      </li>
                    ))}
                  </ul>
                </li>
              </ul>
            </nav>
          </aside>
          <main className="col col--9">
            <Heading as="h1">Catalog</Heading>
            <p>
              Find released plugins and effectors for the Continuous Compliance Framework (CCF).
              Open a plugin for its configuration, evidence collected and policy bundles.
              Open an effector for its agent configuration, actions, targets and rule parameters.
              Each entry links to its documentation and newest release.
            </p>
            {groups.map((group) => (
              <section key={group.id} aria-labelledby={group.id}>
                <Heading as="h2" id={group.id}>{group.label}</Heading>
                <CardGroup>
                  {group.entries.map((p) => (
                    <Card key={p.id} title={p.label} className="min-w-0 break-words">
                      <p>
                        <Link to={`/${p.route}`}>{p.label} documentation</Link>
                        <br />
                        <code>{repoName(p.repo)}</code>
                      </p>
                      <p>{p.description}</p>
                      <p>
                        Latest version:{' '}
                        <Link href={`https://github.com/${p.repo}/releases/tag/${p.version}`}>
                          <code>{p.version}</code>
                        </Link>
                      </p>
                      {group.id === 'plugins' && (
                        <>
                          <p>Policy bundles:</p>
                          {(p.policies ?? []).length === 0 ? (
                            <p>None mapped yet</p>
                          ) : (
                            <ul>
                              {(p.policies ?? []).map((b) => (
                                <li key={b.repo}>
                                  <Link href={`https://github.com/${b.repo}`}>
                                    <code>{repoName(b.repo)}</code>
                                  </Link>{' '}
                                  <code>{b.version}</code>
                                </li>
                              ))}
                            </ul>
                          )}
                        </>
                      )}
                    </Card>
                  ))}
                </CardGroup>
              </section>
            ))}
          </main>
        </div>
      </div>
    </Layout>
  );
}
