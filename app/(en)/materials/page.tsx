import type { Metadata } from 'next';
import { MaterialsIndexView, hubMetadata } from '../guides/HubViews';

export const metadata: Metadata = hubMetadata('en', 'materials');

export default function Page() {
  return <MaterialsIndexView lang="en" />;
}
