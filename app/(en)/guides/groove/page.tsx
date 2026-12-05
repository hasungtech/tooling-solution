import type { Metadata } from 'next';
import { GrooveView, hubMetadata } from '../../guides/HubViews';

export const metadata: Metadata = hubMetadata('en', 'groove');

export default function Page() {
  return <GrooveView lang="en" />;
}
