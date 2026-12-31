import type { Metadata } from 'next';
import './globals.css';
import { getCurrentUser } from '@/lib/session';
import IdleLogout from '@/components/IdleLogout';
import PasswordExpiryNotice from '@/components/PasswordExpiryNotice';
import { Toaster } from 'react-hot-toast';
import NotificationBell from '@/components/NotificationBell';
import ModuleSidebar from '@/components/ModuleSidebar';
import { prisma } from '@/lib/prisma';
import { getRoleWorkspaceMeta } from '@/lib/roleWorkspace';
import { getSubKantorName } from '@/lib/kantor';

export const metadata: Metadata = {
  title: 'Smart Monitoring',
  description: 'Sistem informasi terpadu: monitoring agunan, collecting kredit, KPI, dan performa kantor.',
};
export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = getCurrentUser();
  let passwordNotice = null;

  if (user) {
    const dbUser = await prisma.user.findUnique({ where: { id: user.id }, select: { passwordChangedAt: true } });
    if (dbUser?.passwordChangedAt) {
      const daysSinceChange = Math.floor((Date.now() - new Date(dbUser.passwordChangedAt).getTime()) / (1000 * 60 * 60 * 24));
      const daysRemaining = Math.max(0, 90 - daysSinceChange);
      passwordNotice = <PasswordExpiryNotice daysRemaining={daysRemaining} isExpired={daysRemaining <= 0} />;
    }
  }

  if (!user) {
    return (
      <html lang="id" suppressHydrationWarning>
        <body suppressHydrationWarning>
        <Toaster position="top-right" />
          {children}
        </body>
      </html>
    );
  }

  const roleMeta = getRoleWorkspaceMeta(user.role);
  const subKantorLabel = user.subKantor ? getSubKantorName(user.subKantor) : null;

  return (
    <html lang="id" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Toaster position="top-right" />
        <IdleLogout />
        <div className="app-layout">
          <ModuleSidebar userNama={user.nama} userRole={user.role} />

          <main className="app-main">
            <header className="app-topbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 12px',
                    borderRadius: 999,
                    background: roleMeta.softBg,
                    color: roleMeta.accent,
                    border: `1px solid ${roleMeta.accent}33`,
                    fontSize: '0.78rem',
                    fontWeight: 800,
                  }}
                >
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: roleMeta.accent }} />
                  {roleMeta.label}
                </span>
                {subKantorLabel && subKantorLabel !== '-' && (
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: '#f1f5f9',
                      color: '#475569',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                    }}
                  >
                    {subKantorLabel}
                  </span>
                )}
              </div>
              <div className="topbar-actions" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#475569' }}>
                  {user.nama}
                </span>
                <NotificationBell />
              </div>
            </header>
            <div className="app-content">
              {passwordNotice}
              {children}
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}