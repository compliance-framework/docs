import React from 'react';
import {Redirect, useLocation} from '@docusaurus/router';

export default function ReleasedAlias({to}: {to: string}) {
  const {search, hash} = useLocation();
  return <Redirect to={`${to}${search}${hash}`} />;
}
