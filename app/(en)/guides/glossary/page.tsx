import type { Metadata } from 'next';
import { GlossaryView, hubMetadata } from '../HubViews';

export const metadata: Metadata = hubMetadata('en', 'glossary');

export default function Page() {
  return <GlossaryView lang="en" />;
}
