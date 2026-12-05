import type { Metadata } from 'next';
import { MeasureView, hubMetadata } from '../HubViews';

export const metadata: Metadata = hubMetadata('en', 'measure');

export default function Page() {
  return <MeasureView lang="en" />;
}
