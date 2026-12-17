import type {LoadContext, Plugin} from '@docusaurus/types';
import {releasedAliases} from './routes.mjs';

type Options = {
  instances: {id: string; kind: string; route: string; lines: string[]}[];
};

export default function releasedAliasesPlugin(context: LoadContext, {instances}: Options): Plugin {
  return {
    name: 'released-product-aliases',
    async allContentLoaded({allContent, actions}) {
      const docsContent = allContent['docusaurus-plugin-content-docs'];
      for (const alias of releasedAliases(instances, docsContent, context.baseUrl)) {
        actions.addRoute({
          path: alias.path,
          component: '@site/src/plugins/released-aliases/Redirect.tsx',
          exact: true,
          props: {to: alias.to},
        });
      }
    },
  };
}
