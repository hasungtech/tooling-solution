import type { Metadata } from 'next';
import { ConvertView, hubMetadata } from '../HubViews';

export const metadata: Metadata = hubMetadata('en', 'convert');

export default function Page() {
  return <ConvertView lang="en" />;
}
