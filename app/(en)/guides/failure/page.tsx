import type { Metadata } from 'next';
import { FailureView, hubMetadata } from '../../guides/HubViews';

export const metadata: Metadata = hubMetadata('en', 'failure');

export default function Page() {
  return <FailureView lang="en" />;
}
