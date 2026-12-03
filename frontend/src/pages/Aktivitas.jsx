import { useCallback, useState } from 'react';
import { History, Shield, Filter } from 'lucide-react';
import usePolling from '../hooks/usePolling';
import { getActivityLogs } from '../services/api';
import KepalaHalaman from '../components/KepalaHalaman';
import Kartu from '../components/Kartu';
import StatusData from '../components/StatusData';
import { kolomKecil } from '../components/Form';
import { tanggalPendek, jamMenit } from '../utils/waktu';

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
                  <th className="px-3 py-2.5 font-medium">Detail Perubahan</th>
                  <th className="py-2.5 pl-3 pr-5 font-mono text-right font-medium">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garis">
                {list.map((log) => {
                  let parsedDetails = log.details;
                  try {
                    if (typeof log.details === 'string') {
                      parsedDetails = JSON.stringify(JSON.parse(log.details));
                    }
                  } catch {
                    parsedDetails = log.details;
                  }

                  return (
                    <tr key={log.id}>
                      <td className="whitespace-nowrap py-3 pl-5 pr-3 font-mono text-tinta-2">
                        {tanggalPendek(log.created_at)}, {jamMenit(log.created_at)}
                      </td>
                      <td className="px-3 py-3 font-semibold text-tinta">
                        {log.user?.full_name || log.user?.username || 'Sistem'}
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded-md bg-abu px-2 py-0.5 font-mono text-[11px] font-bold text-tinta-2">
                          {log.module}
                        </span>
                      </td>
                      <td className="px-3 py-3">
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
                      <td className="px-3 py-3 font-mono text-[11px] text-tinta-2 max-w-xs truncate" title={parsedDetails}>
                        {parsedDetails || '-'}
                      </td>
                      <td className="py-3 pl-3 pr-5 font-mono text-[11px] text-right text-tinta-2">
                        {log.ip_address || '127.0.0.1'}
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
