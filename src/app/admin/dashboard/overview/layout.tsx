import PageContainer from '@/components/layout/page-container';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import OverViewPage from '@/features/overview/components/overview';
import React from 'react';

export default function OverViewLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return <div>{children}</div>;
}
