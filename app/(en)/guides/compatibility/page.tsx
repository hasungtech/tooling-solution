import type { Metadata } from 'next';
import { CompatView, hubMetadata } from '../HubViews';

export const metadata: Metadata = hubMetadata('en', 'compat');

export default function Page() {
  return <CompatView lang="en" />;
}
