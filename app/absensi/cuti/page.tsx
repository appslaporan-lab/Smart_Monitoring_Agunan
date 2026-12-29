import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import CutiClient from './CutiClient';

export const dynamic = 'force-dynamic';

export default async function CutiPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');

  return <CutiClient currentUser={user} />;
}
