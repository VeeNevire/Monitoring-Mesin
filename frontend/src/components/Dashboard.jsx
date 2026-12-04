import { useEffect, useRef } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import dayjs from 'dayjs';
import { toast } from 'sonner';
import { CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import usePolling from '../hooks/usePolling';
import { getDashboard, getDowntime, getMesin, getOEE, getRingkasan } from '../services/api';
import PapanShift from './PapanShift';
import KartuOEE from './KartuOEE';
import StatusMesin from './StatusMesin';
import GrafikProduksiVsTarget from './GrafikProduksiVsTarget';
import TabelDowntime from './TabelDowntime';
import Panel from './Panel';
import { angka, persen } from '../utils/oee';
import { isMesinJalan } from './andon';
import { tanggalPendek, jamMenit } from '../utils/waktu';

const INTERVAL = 10000;
const muatDashboard = () => getDashboard();
const muatRingkasan = () => getRingkasan(dayjs().format('YYYY-MM-DD'));
const muatDowntime = () => getDowntime();

export default function Dashboard() {
  const { segarkanShell } = useOutletContext() ?? {};
  const dash = usePolling(muatDashboard, INTERVAL);
  const oee = usePolling(getOEE, INTERVAL);
  const mesin = usePolling(getMesin, INTERVAL);
  const ringkasan = usePolling(muatRingkasan, INTERVAL);
  const downtime = usePolling(muatDowntime, INTERVAL);

  const semua = [dash, oee, mesin, ringkasan, downtime];
  const memuat = semua.some((s) => s.loading);

  const muatSemua = () => {
    semua.forEach((s) => s.reload());
    segarkanShell?.();
  };

  const dData = dash.data;
  const prod = dData?.production;
  const machines = dData?.machines;

  const total = prod?.actual_quantity ?? ringkasan.data?.reduce((s, d) => s + d.aktual, 0) ?? 0;
  const target = prod?.target_quantity ?? ringkasan.data?.reduce((s, d) => s + d.target, 0) ?? 0;
  const tercapai = target > 0 && total >= target;
  const daftar = mesin.data ?? [];

  const rawOee = dData?.oee_today?.oee ?? oee.data?.keseluruhan?.oee ?? 0;
  const nilaiOee = rawOee > 1 ? rawOee / 100 : rawOee;

  const jumlahJalan = machines?.by_status?.RUNNING ?? daftar.filter((m) => isMesinJalan(m.status)).length;
  const totalMesin = machines?.total ?? daftar.length;

  // Notifikasi saat target tercapai, sekali per kunjungan
  const sudahDiberitahu = useRef(false);
  useEffect(() => {
    if (tercapai && !sudahDiberitahu.current) {
      sudahDiberitahu.current = true;
      toast.success('Target hari ini tercapai', { description: `${angka(total)} dari ${angka(target)} pcs.` });
    }
  }, [tercapai, total, target]);

  return (
    <>
      <PapanShift
        total={total}
        target={target}
        oee={nilaiOee}
        jalan={jumlahJalan}
        jumlahMesin={totalMesin}
        downtime={downtime.data ?? []}
        memuat={memuat}
        diperbarui={oee.diperbarui}
        onMuatUlang={muatSemua}
      />

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <GrafikProduksiVsTarget
            index={1}
            data={ringkasan.data}
            keterangan="Output per jam semua mesin. Target per jam = kapasitas mesin."
            loading={ringkasan.loading}
            error={ringkasan.error}
            onCobaLagi={ringkasan.reload}
          />
        </div>
        <div className="xl:col-span-4">
          <KartuOEE
            index={2}
            {...(oee.data?.keseluruhan ?? {})}
            judul="Rincian OEE Hari Ini"
            keterangan="Standar industri OEE per shift berjalan."
            loading={oee.loading}
            error={oee.error}
            onCobaLagi={oee.reload}
          />
        </div>
        <div className="xl:col-span-5">
          <StatusMesin
            index={3}
            daftarMesin={mesin.data}
            oeePerMesin={oee.data?.per_mesin}
            loading={mesin.loading}
            error={mesin.error}
            onCobaLagi={mesin.reload}
          />
        </div>
        <div className="xl:col-span-7">
          <TabelDowntime
            index={4}
            judul="Downtime terbaru"
            keterangan="Catatan downtime real-time dari backend."
            data={downtime.data}
            batas={5}
            loading={downtime.loading}
            error={downtime.error}
            onCobaLagi={downtime.reload}
            aksi={
              <Link to="/mesin" className="shrink-0 text-[12px] font-semibold text-sinyal hover:underline">
                Kelola di halaman Mesin
              </Link>
            }
          />
        </div>

        {/* Produksi Terkini dari Backend */}
        {dData?.recent_productions?.length > 0 && (
          <div className="xl:col-span-12">
            <Panel index={5}>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-[15px] font-semibold tracking-tight">Log Produksi Terkini (Backend API)</h2>
                  <p className="mt-0.5 text-[12px] text-tinta-2">Catatan output produksi yang baru saja dilaporkan.</p>
                </div>
                <Link to="/produksi" className="text-[12px] font-semibold text-sinyal hover:underline">
                  Buka Halaman Produksi
                </Link>
              </div>
              <div className="-mx-5 overflow-x-auto">
                <table className="w-full min-w-[36rem] border-collapse text-left text-kecil">
                  <thead>
                    <tr className="border-b border-garis text-tinta-2">
                      <th className="py-2.5 pl-5 pr-3 font-medium">Waktu</th>
                      <th className="px-3 py-2.5 font-medium">Mesin</th>
                      <th className="px-3 py-2.5 font-medium">Produk</th>
                      <th className="px-3 py-2.5 font-medium">Shift</th>
                      <th className="px-3 py-2.5 text-right font-medium">Good</th>
                      <th className="px-3 py-2.5 text-right font-medium">Reject</th>
                      <th className="px-3 py-2.5 text-right font-medium">Total</th>
                      <th className="py-2.5 pl-3 pr-5 text-center font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="angka divide-y divide-garis">
                    {dData.recent_productions.map((p) => (
                      <tr key={p.id}>
                        <td className="whitespace-nowrap py-3 pl-5 pr-3">
                          {tanggalPendek(p.production_date || p.created_at)}
                        </td>
                        <td className="px-3 py-3 font-semibold">{p.mesin?.name || p.mesin?.code}</td>
                        <td className="px-3 py-3 text-tinta-2">{p.product?.name || '-'}</td>
                        <td className="px-3 py-3">{p.shift?.name || '-'}</td>
                        <td className="px-3 py-3 text-right font-semibold text-andon-hijau">{angka(p.good_quantity)}</td>
                        <td className="px-3 py-3 text-right text-andon-merah">{angka(p.reject_quantity)}</td>
                        <td className="px-3 py-3 text-right font-bold">{angka(p.total_quantity)}</td>
                        <td className="py-3 pl-3 pr-5 text-center">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              p.status === 'VERIFIED'
                                ? 'bg-andon-hijau/10 text-andon-hijau'
                                : p.status === 'REJECTED'
                                ? 'bg-andon-merah/10 text-andon-merah'
                                : 'bg-sinyal/10 text-sinyal'
                            }`}
                          >
                            {p.status === 'VERIFIED' ? <CheckCircle2 className="size-3" /> : <Clock className="size-3" />}
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
        )}
      </div>
    </>
  );
}
