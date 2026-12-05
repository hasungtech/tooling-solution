import type { Metadata } from 'next';
import { OrderView, hubMetadata } from '../HubViews';

export const metadata: Metadata = hubMetadata('en', 'order');

export default function Page() {
  return <OrderView lang="en" />;
}
