import { useState } from 'react';
import { CircleCheck, Wrench } from 'lucide-react';
import Lampu from './Lampu';
import StatusData from './StatusData';
import Panel from './Panel';
import { durasiMenit, formatDurasi, jamMenit, tanggalPendek } from '../utils/waktu';

// Tabel catatan downtime dengan pembaruan status dan penutupan downtime backend
export default function TabelDowntime({ index = 0, data, onTutup, judul = 'Downtime', keterangan, aksi, batas, loading, error, onCobaLagi }) {
  const [menutup, setMenutup] = useState(null);
  const [modalResolve, setModalResolve] = useState(null);
  const [tindakan, setTindakan] = useState('');

  const baris = batas ? data?.slice(0, batas) : data;

  const bukaTutup = (d) => {
    setModalResolve(d);
    setTindakan('Perbaikan selesai dan mesin telah siap beroperasi kembali.');
  };

  const konfirmasiTutup = async (e) => {
    e.preventDefault();
    if (!modalResolve) return;
    const d = modalResolve;
    setMenutup(d.id);
    try {
      await onTutup({ ...d, action_taken: tindakan.trim() || 'Perbaikan selesai' });
      setModalResolve(null);
    } finally {
      setMenutup(null);
    }
  };

  return (
    <Panel index={index}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight">{judul}</h2>
          {keterangan && <p className="mt-0.5 text-[12px] text-tinta-2">{keterangan}</p>}
        </div>
        {aksi}
      </div>

      <StatusData loading={loading} error={error} onCobaLagi={onCobaLagi} kosong={!data?.length} pesanKosong="Belum ada downtime tercatat." tinggi="h-40">
        <div className="-mx-5 overflow-x-auto">
          <table className="w-full min-w-[42rem] border-collapse text-left text-kecil">
            <thead>
              <tr className="border-b border-garis text-tinta-2">
                <th scope="col" className="py-2.5 pl-5 pr-3 font-medium">Mesin</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Mulai</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Selesai</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Durasi</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Penyebab / Tindakan</th>
                {onTutup && <th scope="col" className="py-2.5 pl-3 pr-5 text-right font-medium"><span className="sr-only">Aksi</span></th>}
              </tr>
            </thead>
            <tbody className="angka divide-y divide-garis">
              {baris?.map((d) => {
                const aktif = d.selesai === null || d.status === 'OPEN';
                return (
                  <tr key={d.id} className={aktif ? 'bg-andon-merah/[0.06]' : undefined}>
                    <td className="py-3 pl-5 pr-3">
                      <span className="flex items-center gap-2 font-semibold">
                        {aktif && <Lampu tingkat="merah" className="animate-pulse" />}
                        {d.nama_mesin}
                      </span>
                      {d.kode_mesin && <span className="block text-[11px] text-tinta-2">{d.kode_mesin}</span>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {tanggalPendek(d.mulai)}, {jamMenit(d.mulai)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {aktif ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-andon-merah">
                          <span className="size-1.5 rounded-full bg-andon-merah" />
                          Masih berhenti
                        </span>
                      ) : (
                        jamMenit(d.selesai)
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {d.durasi_menit ? formatDurasi(d.durasi_menit) : formatDurasi(durasiMenit(d.mulai, d.selesai))}
                    </td>
                    <td className="px-3 py-3">
                      <span className="font-medium text-tinta">{d.alasan}</span>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-abu px-2 py-0.5 text-[0.7rem] text-tinta-2">{d.kategori}</span>
                        {d.action_taken && d.action_taken !== d.alasan && (
                          <span className="text-[11px] text-tinta-2 italic">Solusi: {d.action_taken}</span>
                        )}
                      </div>
                    </td>
                    {onTutup && (
                      <td className="py-3 pl-3 pr-5 text-right">
                        {aktif && (
                          <button
                            type="button"
                            onClick={() => bukaTutup(d)}
                            disabled={menutup === d.id}
                            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-tinta px-3 py-1.5 font-semibold text-putih hover:bg-panel disabled:opacity-60"
                          >
                            <CircleCheck className="size-3.5" aria-hidden="true" />
                            {menutup === d.id ? 'Menyelesaikan…' : 'Selesaikan downtime'}
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </StatusData>

      {/* Modal dialog penyelesaian downtime */}
      {modalResolve && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-putih p-6 shadow-2xl">
            <h3 className="text-h3 font-bold text-tinta">Selesaikan Downtime Mesin</h3>
            <p className="mt-1 text-kecil text-tinta-2">
              Mesin <span className="font-semibold text-tinta">{modalResolve.nama_mesin}</span> akan ditandai kembali berjalan (RUNNING).
            </p>
            <form onSubmit={konfirmasiTutup} className="mt-4 space-y-4">
              <div>
                <label className="block text-kecil font-medium text-tinta">Tindakan Perbaikan (Action Taken)</label>
                <textarea
                  rows={3}
                  required
                  value={tindakan}
                  onChange={(e) => setTindakan(e.target.value)}
                  placeholder="Deskripsikan tindakan yang telah dilakukan untuk memperbaiki mesin..."
                  className="mt-1.5 w-full rounded-xl border border-garis p-3 text-kecil text-tinta focus:border-sinyal focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalResolve(null)}
                  className="rounded-full px-4 py-2 text-kecil font-semibold text-tinta-2 hover:bg-abu"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={menutup === modalResolve.id}
                  className="rounded-full bg-sinyal px-4 py-2 text-kecil font-semibold text-putih hover:bg-sinyal-tua disabled:opacity-60"
                >
                  {menutup === modalResolve.id ? 'Menyimpan…' : 'Konfirmasi Selesai'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Panel>
  );
}
