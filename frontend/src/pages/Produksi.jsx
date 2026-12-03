import { useCallback, useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { Plus, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { useOutletContext } from 'react-router-dom';
import usePolling from '../hooks/usePolling';
import { getMesin, getProducts, getProduksi, getRingkasan, getShifts, postProduksi, verifyProduksi } from '../services/api';
import KepalaHalaman from '../components/KepalaHalaman';
import GrafikProduksiVsTarget from '../components/GrafikProduksiVsTarget';
import Kartu from '../components/Kartu';
import Modal from '../components/Modal';
import StatusData from '../components/StatusData';
import { Bidang, kolom, kolomKecil, tombolUtama } from '../components/Form';
import { angka, persen } from '../utils/oee';
import { shiftSekarang, tanggalPendek } from '../utils/waktu';

const hariIni = () => dayjs().format('YYYY-MM-DD');

export default function Produksi() {
  const { peran, segarkanShell } = useOutletContext() ?? {};
  const [filter, setFilter] = useState({ tanggal: hariIni(), shift: '', mesin_id: '' });
  const [daftarProduk, setDaftarProduk] = useState([]);
  const [daftarShift, setDaftarShift] = useState([]);
  const [modalBuka, setModalBuka] = useState(false);

  const ubahFilter = (k) => (e) => setFilter((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    getProducts().then((p) => setDaftarProduk(p || []));
    getShifts().then((s) => setDaftarShift(s || []));
  }, []);

  const muatLog = useCallback(() => getProduksi(filter), [filter]);
  const muatRingkasan = useCallback(() => getRingkasan(filter.tanggal, filter.mesin_id), [filter.tanggal, filter.mesin_id]);
  const log = usePolling(muatLog, 8000);
  const ringkasan = usePolling(muatRingkasan, 8000);
  const mesin = usePolling(getMesin, null);

  const setelahSimpan = () => {
    log.reload();
    ringkasan.reload();
    segarkanShell?.();
  };

  const verifikasi = async (id, status) => {
    try {
      await verifyProduksi(id, { status, notes: `Diverifikasi oleh ${peran || 'Supervisor'}` });
      toast.success(`Catatan produksi berhasil di-${status.toLowerCase()}`);
      log.reload();
      ringkasan.reload();
      segarkanShell?.();
    } catch (err) {
      toast.error('Gagal memverifikasi', { description: err.message });
    }
  };

  const namaMesin = mesin.data?.find((m) => String(m.id) === filter.mesin_id)?.nama;

  return (
    <>
      <KepalaHalaman judul="Produksi" deskripsi="Catat hasil produksi aktual dan reject, lalu bandingkan dengan target rencana." />

      <div role="search" aria-label="Filter log produksi" className="mb-5 flex flex-wrap items-center gap-2">
        <input type="date" aria-label="Tanggal" value={filter.tanggal} onChange={ubahFilter('tanggal')} className={`${kolomKecil} angka`} />
        <select aria-label="Shift" value={filter.shift} onChange={ubahFilter('shift')} className={kolomKecil}>
          <option value="">Semua shift</option>
          {daftarShift.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.start_time}-{s.end_time})
            </option>
          ))}
        </select>
        <select aria-label="Mesin" value={filter.mesin_id} onChange={ubahFilter('mesin_id')} className={kolomKecil}>
          <option value="">Semua mesin</option>
          {mesin.data?.map((m) => (
            <option key={m.id} value={m.id}>
              {m.kode ? `[${m.kode}] ` : ''}{m.nama}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => setModalBuka(true)} className={`${tombolUtama} ml-auto`}>
          <Plus className="size-4" aria-hidden="true" />
          Catat Produksi
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-12">
          <GrafikProduksiVsTarget
            index={0}
            data={ringkasan.data}
            keterangan={`${namaMesin ?? 'Semua mesin'}, ${tanggalPendek(filter.tanggal)}.`}
            loading={ringkasan.loading}
            error={ringkasan.error}
            onCobaLagi={ringkasan.reload}
          />
        </div>
        <div className="lg:col-span-12">
          <TabelLog log={log} peran={peran} onVerifikasi={verifikasi} />
        </div>
      </div>

      <Modal
        buka={modalBuka}
        onTutup={() => setModalBuka(false)}
        judul="Catat Hasil Produksi"
        deskripsi="Input data produksi aktual dan reject per mesin dan produk."
      >
        <FormProduksi
          daftarMesin={mesin.data}
          daftarProduk={daftarProduk}
          daftarShift={daftarShift}
          onTersimpan={() => {
            setModalBuka(false);
            setelahSimpan();
          }}
        />
      </Modal>
    </>
  );
}

function FormProduksi({ daftarMesin, daftarProduk = [], daftarShift = [], onTersimpan }) {
  const awal = () => ({
    mesin_id: '',
    product_id: '',
    shift_id: String(shiftSekarang()),
    tanggal: hariIni(),
    good_quantity: '',
    reject_quantity: '0',
    notes: '',
  });

  const [form, setForm] = useState(awal);
  const [salah, setSalah] = useState({});
  const [menyimpan, setMenyimpan] = useState(false);
  const ubah = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Set default product if available
  useEffect(() => {
    if (daftarProduk.length && !form.product_id) {
      setForm((f) => ({ ...f, product_id: String(daftarProduk[0].id) }));
    }
    if (daftarMesin?.length && !form.mesin_id) {
      setForm((f) => ({ ...f, mesin_id: String(daftarMesin[0].id) }));
    }
  }, [daftarProduk, daftarMesin]);

  const kirim = async (e) => {
    e.preventDefault();
    const good = Number(form.good_quantity);
    const reject = Number(form.reject_quantity);
    const s = {};

    if (!form.mesin_id) s.mesin_id = 'Pilih mesin.';
    if (!form.product_id) s.product_id = 'Pilih produk.';
    if (form.good_quantity === '' || !Number.isInteger(good) || good < 0) {
      s.good_quantity = 'Isi jumlah produk bagus (>= 0).';
    }
    if (form.reject_quantity === '' || !Number.isInteger(reject) || reject < 0) {
      s.reject_quantity = 'Isi jumlah reject (>= 0).';
    }

    setSalah(s);
    if (Object.keys(s).length) return;

    setMenyimpan(true);
    try {
      const total = good + reject;
      const baru = await postProduksi({
        mesin_id: Number(form.mesin_id),
        product_id: Number(form.product_id),
        shift_id: Number(form.shift_id),
        production_date: form.tanggal,
        good_quantity: good,
        reject_quantity: reject,
        total_quantity: total,
        notes: form.notes || undefined,
      });

      toast.success('Produksi berhasil dicatat ke backend', {
        description: `${baru.nama_mesin}: ${good} good, ${reject} reject (Total: ${total} pcs).`,
      });
      setForm((f) => ({ ...awal(), mesin_id: f.mesin_id, product_id: f.product_id }));
      onTersimpan();
    } catch (err) {
      toast.error('Produksi gagal dicatat', { description: err.message });
    } finally {
      setMenyimpan(false);
    }
  };

  const totalKalkulasi = (Number(form.good_quantity) || 0) + (Number(form.reject_quantity) || 0);

  return (
    <form onSubmit={kirim} noValidate className="grid grid-cols-2 gap-3.5">
        <Bidang label="Mesin" id="p-mesin" salah={salah.mesin_id} className="col-span-2">
          <select id="p-mesin" value={form.mesin_id} onChange={ubah('mesin_id')} className={kolom}>
            <option value="">{daftarMesin ? 'Pilih mesin' : 'Memuat…'}</option>
            {daftarMesin?.map((m) => (
              <option key={m.id} value={m.id}>
                {m.kode ? `[${m.kode}] ` : ''}{m.nama}
              </option>
            ))}
          </select>
        </Bidang>

        <Bidang label="Produk" id="p-produk" salah={salah.product_id} className="col-span-2">
          <select id="p-produk" value={form.product_id} onChange={ubah('product_id')} className={kolom}>
            <option value="">Pilih produk</option>
            {daftarProduk.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} — {p.name} ({p.cycle_time}s)
              </option>
            ))}
          </select>
        </Bidang>

        <Bidang label="Tanggal Produksi" id="p-tgl">
          <input id="p-tgl" type="date" value={form.tanggal} onChange={ubah('tanggal')} className={`${kolom} angka`} />
        </Bidang>

        <Bidang label="Shift Kerja" id="p-shift">
          <select id="p-shift" value={form.shift_id} onChange={ubah('shift_id')} className={kolom}>
            {daftarShift.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Bidang>

        <Bidang label="Good Quantity (Bagus)" id="p-good" salah={salah.good_quantity}>
          <input
            id="p-good"
            type="number"
            inputMode="numeric"
            min="0"
            value={form.good_quantity}
            onChange={ubah('good_quantity')}
            placeholder="0"
            className={`${kolom} angka`}
          />
        </Bidang>

        <Bidang label="Reject Quantity (Cacat)" id="p-reject" salah={salah.reject_quantity}>
          <input
            id="p-reject"
            type="number"
            inputMode="numeric"
            min="0"
            value={form.reject_quantity}
            onChange={ubah('reject_quantity')}
            placeholder="0"
            className={`${kolom} angka`}
          />
        </Bidang>

        <div className="col-span-2 rounded-xl bg-abu px-3.5 py-2 text-kecil text-tinta-2 flex justify-between items-center">
          <span>Total Kalkulasi:</span>
          <span className="font-bold text-tinta angka">{angka(totalKalkulasi)} pcs</span>
        </div>

        <Bidang label="Catatan (Opsional)" id="p-notes" className="col-span-2">
          <input
            id="p-notes"
            type="text"
            value={form.notes}
            onChange={ubah('notes')}
            placeholder="Contoh: Burr tajam pada batch awal"
            className={kolom}
          />
        </Bidang>

        <button type="submit" disabled={menyimpan} className={`${tombolUtama} col-span-2 mt-1`}>
          <Plus className="size-4" aria-hidden="true" />
          {menyimpan ? 'Menyimpan ke API…' : 'Simpan Catatan Produksi'}
        </button>
      </form>
  );
}

function TabelLog({ log, peran, onVerifikasi }) {
  const data = log.data;
  const canVerify = peran === 'ADMIN' || peran === 'SUPERVISOR';

  const total = data?.reduce(
    (a, p) => ({
      bagus: a.bagus + (p.jumlah_bagus || 0),
      reject: a.reject + (p.jumlah_reject || 0),
      hasil: a.hasil + (p.jumlah_hasil || 0),
    }),
    { bagus: 0, reject: 0, hasil: 0 },
  );

  return (
    <Kartu index={2} judul="Log produksi" keterangan={data ? `${data.length} catatan produksi` : undefined}>
      <StatusData loading={log.loading} error={log.error} onCobaLagi={log.reload} kosong={!data?.length} pesanKosong="Belum ada produksi tercatat untuk filter ini." tinggi="h-40">
        <div className="-mx-5 overflow-x-auto">
          <table className="angka w-full min-w-[42rem] border-collapse text-left text-kecil">
            <thead>
              <tr className="border-b border-garis text-tinta-2">
                <th scope="col" className="py-2.5 pl-5 pr-3 font-medium">Tanggal</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Mesin</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Produk</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Shift</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">Bagus (Good)</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">Reject</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">Total</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">Reject %</th>
                <th scope="col" className="px-3 py-2.5 text-center font-medium">Status</th>
                {canVerify && <th scope="col" className="py-2.5 pl-3 pr-5 text-right font-medium">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-garis">
              {data?.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap py-3 pl-5 pr-3">
                    {tanggalPendek(p.waktu)}
                  </td>
                  <td className="px-3 py-3 font-semibold">{p.nama_mesin}</td>
                  <td className="px-3 py-3 text-tinta-2">{p.nama_produk}</td>
                  <td className="px-3 py-3">{p.shift}</td>
                  <td className="px-3 py-3 text-right font-semibold text-andon-hijau">{angka(p.jumlah_bagus)}</td>
                  <td className="px-3 py-3 text-right text-andon-merah">{angka(p.jumlah_reject)}</td>
                  <td className="px-3 py-3 text-right font-bold">{angka(p.jumlah_hasil)}</td>
                  <td className="px-3 py-3 text-right">{p.jumlah_hasil ? persen(p.jumlah_reject / p.jumlah_hasil) : '0%'}</td>
                  <td className="px-3 py-3 text-center">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        p.status === 'VERIFIED'
                          ? 'bg-andon-hijau/10 text-andon-hijau'
                          : p.status === 'REJECTED'
                          ? 'bg-andon-merah/10 text-andon-merah'
                          : 'bg-sinyal/10 text-sinyal'
                      }`}
                    >
                      {p.status === 'VERIFIED' ? <CheckCircle2 className="size-3" /> : p.status === 'REJECTED' ? <XCircle className="size-3" /> : <Clock className="size-3" />}
                      {p.status}
                    </span>
                  </td>
                  {canVerify && (
                    <td className="py-3 pl-3 pr-5 text-right">
                      {p.status === 'PENDING' && (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onVerifikasi(p.id, 'VERIFIED')}
                            className="rounded-full bg-andon-hijau/10 px-2.5 py-1 text-[11px] font-semibold text-andon-hijau hover:bg-andon-hijau/20"
                          >
                            Verifikasi
                          </button>
                          <button
                            type="button"
                            onClick={() => onVerifikasi(p.id, 'REJECTED')}
                            className="rounded-full bg-andon-merah/10 px-2.5 py-1 text-[11px] font-semibold text-andon-merah hover:bg-andon-merah/20"
                          >
                            Tolak
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
            {total && (
              <tfoot>
                <tr className="border-t border-tinta font-semibold">
                  <td colSpan={4} className="py-3 pl-5 pr-3">Total Rekap</td>
                  <td className="px-3 py-3 text-right text-andon-hijau">{angka(total.bagus)}</td>
                  <td className="px-3 py-3 text-right text-andon-merah">{angka(total.reject)}</td>
                  <td className="px-3 py-3 text-right">{angka(total.hasil)}</td>
                  <td className="px-3 py-3 text-right">{total.hasil ? persen(total.reject / total.hasil) : '0%'}</td>
                  <td colSpan={canVerify ? 2 : 1}></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </StatusData>
    </Kartu>
  );
}
