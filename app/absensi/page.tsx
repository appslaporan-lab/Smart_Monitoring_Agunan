import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import AbsensiClient from './AbsensiClient';

export const dynamic = 'force-dynamic';

export default async function AbsensiPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');

  return <AbsensiClient currentUser={user} />;
}
