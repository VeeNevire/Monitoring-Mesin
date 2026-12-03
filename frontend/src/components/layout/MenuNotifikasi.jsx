import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import useKlikLuar from '../../hooks/useKlikLuar';
import { easeOut } from '../../utils/gerak';
import { jamMenit } from '../../utils/waktu';
import { getNotifications, putNotificationRead } from '../../services/api';
import { isMesinBerhenti, isMesinMaintenance } from '../andon';

const KUNCI_DIBACA = 'mp-notif-dibaca';

function bacaLokalAwal() {
  try {
    const raw = sessionStorage.getItem(KUNCI_DIBACA);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

// Pemberitahuan dari backend, produksi pending, & kondisi mesin real-time untuk semua role
export default function MenuNotifikasi({ daftarMesin = [], downtime = [], pendingProduksi = [] }) {
  const [buka, setBuka] = useState(false);
  const [notifBackend, setNotifBackend] = useState([]);
  const [dibacaLokal, setDibacaLokal] = useState(bacaLokalAwal);
  const tutup = () => setBuka(false);
  const ref = useKlikLuar(tutup);

  const muatNotifikasi = async () => {
    try {
      const res = await getNotifications();
      const list = Array.isArray(res) ? res : (res?.records || []);
      setNotifBackend(list);
    } catch {
      // Backend not available or unauthenticated
    }
  };

  useEffect(() => {
    muatNotifikasi();
    const interval = setInterval(muatNotifikasi, 10000);
    return () => clearInterval(interval);
  }, []);

  const tandaiBaca = async (id) => {
    try {
      await putNotificationRead(id);
      setNotifBackend((list) => list.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {
      // ignore
    }
  };

  const tandaiBacaLokal = (id) => {
    setDibacaLokal((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        sessionStorage.setItem(KUNCI_DIBACA, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  // Gabungkan notifikasi backend yang belum dibaca dan kondisi mesin real-time
  const unreadBackend = notifBackend.filter((n) => !n.is_read);

  const butirMesin = [
    ...downtime
      .filter((d) => d.selesai === null || d.status === 'OPEN')
      .map((d) => ({
        id: `d${d.id}`,
        tipe: 'downtime',
        warna: 'bg-andon-merah',
        judul: `${d.nama_mesin || 'Mesin'} berhenti`,
        isi: `${d.alasan || 'Downtime terbuka'}, sejak ${jamMenit(d.mulai || d.start_time)}.`,
        mesinId: d.mesin_id,
      })),
    ...daftarMesin
      .filter((m) => isMesinMaintenance(m.status))
      .map((m) => ({
        id: `m${m.id}`,
        tipe: 'maintenance',
        warna: 'bg-andon-kuning',
        judul: `${m.nama || m.name} dalam maintenance`,
        isi: m.kode || m.code || 'Maintenance terjadwal',
        mesinId: m.id,
      })),
  ].filter((b) => !dibacaLokal.includes(b.id));

  const idPending = `pending-${pendingProduksi.length}`;
  const adaPending = pendingProduksi.length > 0 && !dibacaLokal.includes(idPending);

  const totalNotif = unreadBackend.length + butirMesin.length + (adaPending ? 1 : 0);

  const tandaiSemuaDibaca = async () => {
    if (unreadBackend.length > 0) {
      await Promise.allSettled(unreadBackend.map((n) => putNotificationRead(n.id)));
      setNotifBackend((list) => list.map((n) => ({ ...n, is_read: true })));
    }
    const semuaIdLokal = [...butirMesin.map((b) => b.id), ...(adaPending ? [idPending] : [])];
    if (semuaIdLokal.length > 0) {
      setDibacaLokal((prev) => {
        const next = Array.from(new Set([...prev, ...semuaIdLokal]));
        try {
          sessionStorage.setItem(KUNCI_DIBACA, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        return next;
      });
    }
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Pemberitahuan, ${totalNotif} butir`}
        aria-expanded={buka}
        onClick={() => setBuka((v) => !v)}
        className="relative flex size-10 items-center justify-center rounded-xl border border-garis bg-putih text-tinta/60 transition-colors hover:text-tinta"
      >
        <Bell className="size-[18px]" aria-hidden="true" />
        {totalNotif > 0 && (
          <span className="angka absolute -right-1 -top-1 flex min-w-[18px] items-center justify-center rounded-full bg-andon-merah px-1 text-[10px] font-bold leading-[18px] text-putih ring-2 ring-putih">
            {totalNotif > 99 ? '99+' : totalNotif}
          </span>
        )}
      </button>
      <AnimatePresence>
        {buka && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.2, ease: easeOut }}
            className="absolute right-0 z-40 mt-2 w-84 max-w-[calc(100vw-2rem)] origin-top-right rounded-2xl border border-garis bg-putih p-2 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.3)]"
          >
            <div className="flex items-center justify-between border-b border-garis px-3 py-2">
              <div>
                <span className="text-[13px] font-semibold">Pemberitahuan</span>
                <span className="ml-2 text-[11px] text-tinta-2">{totalNotif} butir</span>
              </div>
              {totalNotif > 0 && (
                <button
                  type="button"
                  onClick={tandaiSemuaDibaca}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-sinyal hover:bg-sinyal/10"
                >
                  <CheckCheck className="size-3.5" />
                  Telah dibaca
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto pt-1">
              {totalNotif === 0 && (
                <p className="px-3 py-4 text-center text-[12px] text-tinta-2">Semua notifikasi telah dibaca.</p>
              )}

              {adaPending && (
                <div className="group flex items-start gap-2.5 rounded-xl p-2.5 hover:bg-permukaan">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-sinyal" />
                  <Link to="/produksi" onClick={tutup} className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-medium leading-snug">
                      {pendingProduksi.length} catatan produksi PENDING
                    </p>
                    <p className="mt-0.5 text-[11px] text-tinta-2">
                      Menunggu verifikasi Supervisor / Admin di menu Produksi.
                    </p>
                  </Link>
                  <button
                    type="button"
                    title="Tandai telah dibaca"
                    onClick={() => tandaiBacaLokal(idPending)}
                    className="size-6 shrink-0 rounded-full p-1 text-tinta-2 hover:bg-abu hover:text-tinta"
                  >
                    <Check className="size-3.5" />
                  </button>
                </div>
              )}

              {/* Notifikasi Sistem / Backend */}
              {unreadBackend.map((n) => (
                <div key={`b-${n.id}`} className="group flex items-start gap-2.5 rounded-xl p-2.5 hover:bg-permukaan">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.type === 'ALERT' ? 'bg-andon-merah' : n.type === 'WARNING' ? 'bg-andon-kuning' : 'bg-sinyal'}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-medium leading-snug">{n.title}</p>
                    <p className="mt-0.5 text-[11px] text-tinta-2 leading-relaxed">{n.message}</p>
                  </div>
                  <button
                    type="button"
                    title="Tandai sudah dibaca"
                    onClick={() => tandaiBaca(n.id)}
                    className="size-6 shrink-0 rounded-full p-1 text-tinta-2 hover:bg-abu hover:text-tinta"
                  >
                    <Check className="size-3.5" />
                  </button>
                </div>
              ))}

              {/* Alert Mesin & Downtime */}
              {butirMesin.map((b) => (
                <div key={b.id} className="group flex items-start gap-2.5 rounded-xl p-2.5 hover:bg-permukaan">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${b.warna}`} aria-hidden="true" />
                  <Link to="/mesin" state={{ mesinId: b.mesinId }} onClick={tutup} className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-medium leading-snug">{b.judul}</span>
                    <span className="mt-0.5 block text-[11px] text-tinta-2">{b.isi}</span>
                  </Link>
                  <button
                    type="button"
                    title="Tandai telah dibaca"
                    onClick={() => tandaiBacaLokal(b.id)}
                    className="size-6 shrink-0 rounded-full p-1 text-tinta-2 hover:bg-abu hover:text-tinta"
                  >
                    <Check className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
