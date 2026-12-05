import type { Metadata } from 'next';
import { FinderView, hubMetadata } from '../../guides/HubViews';

export const metadata: Metadata = hubMetadata('en', 'finder');

export default function Page() {
  return <FinderView lang="en" />;
}
