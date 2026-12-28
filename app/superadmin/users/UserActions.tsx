'use client';

import { useState } from 'react';
import { Trash2, Edit3 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

type Props = {
  userId: number;
  userName: string;
  username: string;
  role: string;
};

export default function UserActions({ userId, userName, username, role }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editNama, setEditNama] = useState(userName);

  const handleSaveNama = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = editNama.trim();
    if (!clean) {
      toast.error('Nama user tidak boleh kosong.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/superadmin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama: clean }),
      });

      const result = await res.json();
      if (!res.ok) {
        toast.error(result.error || 'Gagal mengubah nama user.');
        setLoading(false);
        return;
      }

      toast.success(`Nama user ${username} berhasil diubah menjadi ${clean}.`);
      setEditModalOpen(false);
      router.refresh();
    } catch {
      toast.error('Terjadi kesalahan saat mengubah nama user.');
    } finally {
      setLoading(false);
    }
  };


  const handleDelete = async () => {
    const confirmed = window.confirm(`PERINGATAN! Yakin ingin menghapus user ${userName} (${username})? Semua data terkait (bila ada) bisa ikut terhapus atau menyebabkan error jika ada transaksi.`);
    if (!confirmed) return;

    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch(`/api/superadmin/users/${userId}`, {
        method: 'DELETE',
      });

      const result = await res.json();
      if (!res.ok) {
        toast.error(result.error || 'Gagal menghapus user.');
        setLoading(false);
        return;
      }

      toast.success(`User ${username} berhasil dihapus.`);
      router.refresh();
    } catch {
      toast.error('Terjadi kesalahan saat menghapus user.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {

    const confirmed = window.confirm(`Reset password untuk ${userName} (${username})? Password akan diubah ke default: Password123`);
    if (!confirmed) return;

    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch(`/api/superadmin/users/${userId}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: 'Password123' }),
      });

      const result = await res.json();
      if (!res.ok) {
        toast.error(result.error || 'Gagal mereset password.');
        setLoading(false);
        return;
      }

      setMessage(`Password ${username} berhasil direset. Password default: Password123`);
      setTimeout(() => router.refresh(), 800);
    } catch {
      toast.error('Terjadi kesalahan saat mereset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
      
      
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          className="button secondary"
          disabled={loading}
          onClick={() => {
            setEditNama(userName);
            setEditModalOpen(true);
          }}
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <Edit3 size={15} /> Edit Nama
        </button>
        <button
          type="button"
          className="button secondary"
          disabled={loading}
          onClick={handleResetPassword}
        >
          {loading ? 'Memproses...' : 'Reset Password'}
        </button>
        <button
          type="button"
          style={{ background: '#ef4444', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
          disabled={loading}
          onClick={handleDelete}
        >
          <Trash2 size={16} /> Hapus
        </button>
      </div>

      {editModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: 16,
          }}
        >
          <div className="card" style={{ maxWidth: 420, width: '100%', padding: 24, textAlign: 'left' }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '1.15rem', color: '#0f172a' }}>Edit Nama User</h3>
            <p style={{ margin: '0 0 16px 0', fontSize: '0.85rem', color: '#64748b' }}>
              Username: <strong>{username}</strong> ({role})
            </p>
            <form onSubmit={handleSaveNama}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: 6 }}>
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  className="inputField"
                  value={editNama}
                  onChange={(e) => setEditNama(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setEditModalOpen(false)}
                  disabled={loading}
                >
                  Batal
                </button>
                <button type="submit" className="button" disabled={loading}>
                  {loading ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
