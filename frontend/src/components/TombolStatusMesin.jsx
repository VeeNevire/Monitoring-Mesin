import { useRef, useState } from 'react';
import { ChevronDown, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import useKlikLuar from '../hooks/useKlikLuar';
import { putMesin } from '../services/api';
import Lampu from './Lampu';

const PILIHAN_STATUS = [
  { value: 'RUNNING', label: 'RUNNING', ket: 'Sedang berjalan', tingkat: 'hijau' },
  { value: 'IDLE', label: 'IDLE', ket: 'Siap / standby', tingkat: 'kuning' },
  { value: 'MAINTENANCE', label: 'MAINTENANCE', ket: 'Perawatan mesin', tingkat: 'kuning' },
  { value: 'DOWNTIME', label: 'DOWNTIME', ket: 'Berhenti gangguan', tingkat: 'merah' },
];

/**
 * 1 tombol aksi cepat untuk mengubah status mesin (RUNNING, IDLE, MAINTENANCE, DOWNTIME).
 */
export default function TombolStatusMesin({ mesin, onBerhasil, ringkas = false }) {
  const [buka, setBuka] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const wadah = useRef(null);

  useKlikLuar(wadah, () => setBuka(false), buka);

  const pilih = async (statusBaru) => {
    setBuka(false);
    if (statusBaru === mesin.status) return;
    setSibuk(true);
    try {
      await putMesin(mesin.id, { status: statusBaru });
      toast.success(`Status ${mesin.nama || mesin.name} diubah ke ${statusBaru}`);
      onBerhasil?.();
    } catch (err) {
      toast.error('Gagal mengubah status mesin', { description: err.message });
    } finally {
      setSibuk(false);
    }
  };

  return (
    <div ref={wadah} className="relative inline-block text-left">
      <button
        type="button"
        disabled={sibuk}
        onClick={() => setBuka((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={buka}
        title="Ubah Status Mesin"
        className={
          ringkas
            ? 'inline-flex items-center gap-1.5 rounded-lg border border-garis bg-putih px-2.5 py-1 text-[12px] font-semibold text-tinta hover:bg-abu disabled:opacity-50'
            : 'inline-flex items-center gap-2 rounded-full border border-garis bg-putih px-4 py-2 text-kecil font-semibold text-tinta hover:border-tinta hover:bg-abu disabled:opacity-50'
        }
      >
        <RefreshCw className={`size-3.5 ${sibuk ? 'animate-spin' : ''}`} aria-hidden="true" />
        <span>{sibuk ? 'Mengubah…' : 'Ubah Status'}</span>
        <ChevronDown className="size-3.5 text-tinta-2" aria-hidden="true" />
      </button>

      {buka && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-1.5 w-52 overflow-hidden rounded-2xl border border-garis bg-putih p-1.5 shadow-lg"
        >
          {PILIHAN_STATUS.map((opt) => {
            const aktif = opt.value === mesin.status;
            return (
              <button
                key={opt.value}
                type="button"
                role="menuitem"
                onClick={() => pilih(opt.value)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-kecil transition-colors ${
                  aktif ? 'bg-sinyal/10 font-semibold text-sinyal' : 'text-tinta hover:bg-permukaan'
                }`}
              >
                <Lampu tingkat={opt.tingkat} />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold leading-tight">{opt.label}</div>
                  <div className="text-[11px] text-tinta-2">{opt.ket}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
