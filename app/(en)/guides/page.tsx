import type { Metadata } from 'next';
import { GuidesIndexView, hubMetadata } from '../guides/HubViews';

export const metadata: Metadata = hubMetadata('en', 'guides');

export default function Page() {
  return <GuidesIndexView lang="en" />;
}
