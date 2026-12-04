import { useCallback, useState } from 'react';
import usePolling from '../hooks/usePolling';
import { getActivityLogs } from '../services/api';
import KepalaHalaman from '../components/KepalaHalaman';
import Kartu from '../components/Kartu';
import StatusData from '../components/StatusData';
import { kolomKecil } from '../components/Form';
import { tanggalPendek, jamMenit } from '../utils/waktu';

const LABEL_KUNCI = {
  mesin_id: 'ID Mesin',
  produksi_id: 'ID Produksi',
  downtime_id: 'ID Downtime',
  target_id: 'ID Target',
  user_id: 'ID Pengguna',
  product_id: 'ID Produk',
  shift_id: 'ID Shift',
  reason_id: 'ID Alasan',
  code: 'Kode',
  name: 'Nama',
  status: 'Status',
  updated_fields: 'Bagian diubah',
  total_quantity: 'Total',
  good_quantity: 'Bagus',
  reject_quantity: 'Reject',
  target_quantity: 'Target',
  production_date: 'Tanggal',
  duration_minutes: 'Durasi',
  action_taken: 'Tindakan',
  notes: 'Catatan',
  username: 'Username',
  role: 'Peran',
};

function parseDetailEntries(details) {
  if (!details) return [];
  let obj = details;
  if (typeof details === 'string') {
    try {
      obj = JSON.parse(details);
    } catch {
      return [{ label: 'Keterangan', nilai: details }];
    }
  }
  if (typeof obj !== 'object' || obj === null) {
    return [{ label: 'Keterangan', nilai: String(obj) }];
  }
  return Object.entries(obj)
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .map(([k, v]) => {
      const label = LABEL_KUNCI[k] || k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      let nilai = Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? Object.values(v).join(', ') : String(v);
      if (k === 'duration_minutes') nilai = `${nilai} menit`;
      return { label, nilai };
    });
}

export default function Aktivitas() {
  const [filter, setFilter] = useState({ module: '', action: '', page: 1 });

  const muat = useCallback(() => getActivityLogs(filter), [filter]);
  const logs = usePolling(muat, null);

  const list = Array.isArray(logs.data) ? logs.data : (logs.data?.logs || []);

  const ubah = (k) => (e) => setFilter((f) => ({ ...f, [k]: e.target.value }));

  return (
    <>
      <KepalaHalaman
        judul="Log Aktivitas & Audit Trail"
        deskripsi="Riwayat audit seluruh aksi perubahan data, verifikasi produksi, status mesin, dan resolusi downtime."
      />

      <div role="search" aria-label="Filter log aktivitas" className="mb-5 flex flex-wrap items-center gap-2">
        <select value={filter.module} onChange={ubah('module')} className={kolomKecil}>
          <option value="">Semua Modul</option>
          <option value="AUTH">AUTH</option>
          <option value="MESIN">MESIN</option>
          <option value="PRODUKSI">PRODUKSI</option>
          <option value="DOWNTIME">DOWNTIME</option>
          <option value="TARGET">TARGET</option>
          <option value="USER">USER</option>
        </select>
        <select value={filter.action} onChange={ubah('action')} className={kolomKecil}>
          <option value="">Semua Aksi</option>
          <option value="LOGIN">LOGIN</option>
          <option value="LOGOUT">LOGOUT</option>
          <option value="CREATE">CREATE</option>
          <option value="UPDATE">UPDATE</option>
          <option value="DELETE">DELETE</option>
          <option value="VERIFY">VERIFY</option>
          <option value="RESOLVE">RESOLVE</option>
        </select>
      </div>

      <Kartu index={0} judul="Riwayat Audit Trail" keterangan={`${list.length} rekaman aktivitas`}>
        <StatusData loading={logs.loading} error={logs.error} onCobaLagi={logs.reload} kosong={!list.length} pesanKosong="Belum ada catatan aktivitas.">
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[42rem] border-collapse text-left text-kecil">
              <thead>
                <tr className="border-b border-garis text-tinta-2">
                  <th className="py-2.5 pl-5 pr-3 font-medium">Waktu</th>
                  <th className="px-3 py-2.5 font-medium">Pengguna</th>
                  <th className="px-3 py-2.5 font-medium">Modul</th>
                  <th className="px-3 py-2.5 font-medium">Aksi</th>
                  <th className="py-2.5 pl-3 pr-5 font-medium">Detail Perubahan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garis">
                {list.map((log) => {
                  const entries = parseDetailEntries(log.details);

                  return (
                    <tr key={log.id} className="align-top">
                      <td className="whitespace-nowrap py-3 pl-5 pr-3 font-mono text-tinta-2">
                        {tanggalPendek(log.created_at)}, {jamMenit(log.created_at)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-semibold text-tinta">
                        {log.user?.full_name || log.user?.username || 'Sistem'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <span className="rounded-md bg-abu px-2 py-0.5 font-mono text-[11px] font-bold text-tinta-2">
                          {log.module}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            log.action === 'CREATE'
                              ? 'bg-andon-hijau/10 text-andon-hijau'
                              : log.action === 'DELETE'
                              ? 'bg-andon-merah/10 text-andon-merah'
                              : log.action === 'VERIFY' || log.action === 'RESOLVE'
                              ? 'bg-sinyal/10 text-sinyal'
                              : 'bg-abu text-tinta'
                          }`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 pl-3 pr-5">
                        {entries.length ? (
                          <div className="flex flex-wrap gap-1.5">
                            {entries.map((item, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 rounded-lg bg-permukaan px-2 py-0.5 text-[11.5px] text-tinta-2 ring-1 ring-garis"
                              >
                                <span className="font-medium">{item.label}:</span>
                                <span className="font-semibold text-tinta">{item.nilai}</span>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-tinta-2">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </StatusData>
      </Kartu>
    </>
  );
}
