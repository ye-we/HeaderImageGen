import { Suspense } from 'react';
import HeaderGenerator from '@/components/HeaderGenerator';

export const dynamic = 'force-dynamic';

export default function Page() {
  return (
    <Suspense>
      <HeaderGenerator />
    </Suspense>
  );
}
