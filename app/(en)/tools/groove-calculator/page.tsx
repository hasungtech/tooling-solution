import type { Metadata } from 'next';
import { GcalcView, hubMetadata } from '../../guides/HubViews';

export const metadata: Metadata = hubMetadata('en', 'gcalc');

export default function Page() {
  return <GcalcView lang="en" />;
}
