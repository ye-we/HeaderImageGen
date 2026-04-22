import { Suspense } from 'react';
import Gallery from '@/components/HeaderGenerator/Gallery';

export const dynamic = 'force-dynamic';

export default function Page() {
  return (
    <Suspense>
      <Gallery />
    </Suspense>
  );
}
