import type { Metadata } from 'next';

import OverViewPage from '@/features/overview/components/overview';

export const metadata: Metadata = {
  title: 'Dashboard'
};

export default function OverView() {
  return <OverViewPage />;
}
