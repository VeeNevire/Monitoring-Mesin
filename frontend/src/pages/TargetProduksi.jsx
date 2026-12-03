import { useCallback, useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { Plus, Target, Trash2, CalendarCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useOutletContext } from 'react-router-dom';
import usePolling from '../hooks/usePolling';
import { deleteTarget, getMesin, getProducts, getShifts, getTargets, postTarget } from '../services/api';
import KepalaHalaman from '../components/KepalaHalaman';
import Kartu from '../components/Kartu';
import Modal from '../components/Modal';
import StatusData from '../components/StatusData';
import { Bidang, kolom, kolomKecil, tombolUtama } from '../components/Form';
import { angka, persen } from '../utils/oee';
import { tanggalPendek } from '../utils/waktu';

const hariIni = () => dayjs().format('YYYY-MM-DD');

export default function TargetProduksi() {
  const { peran } = useOutletContext() ?? {};
  const [filter, setFilter] = useState({ targetDate: '', mesinId: '', shiftId: '' });
  const [daftarMesin, setDaftarMesin] = useState([]);
  const [daftarProduk, setDaftarProduk] = useState([]);
  const [daftarShift, setDaftarShift] = useState([]);
  const [modalBuka, setModalBuka] = useState(false);

  useEffect(() => {
    getMesin().then((m) => setDaftarMesin(m || []));
    getProducts().then((p) => setDaftarProduk(p || []));
    getShifts().then((s) => setDaftarShift(s || []));
  }, []);

  const ubahFilter = (k) => (e) => setFilter((f) => ({ ...f, [k]: e.target.value }));

  const muatTargets = useCallback(() => getTargets(filter), [filter]);
  const targets = usePolling(muatTargets, null);

  const hapus = async (id) => {
    if (!confirm('Apakah Anda yakin ingin menghapus target ini?')) return;
    try {
      await deleteTarget(id);
      toast.success('Target berhasil dihapus');
      targets.reload();
    } catch (err) {
      toast.error('Gagal menghapus target', { description: err.message });
    }
  };

  const canManage = peran === 'ADMIN' || peran === 'SUPERVISOR';

  return (
    <>
      <KepalaHalaman
        judul="Target Produksi"
        deskripsi="Atur dan pantau target kuantitas produksi per mesin, produk, shift, dan tanggal."
      />

      <div role="search" aria-label="Filter target" className="mb-5 flex flex-wrap items-center gap-2">
        <input
          type="date"
          aria-label="Tanggal Target"
          value={filter.targetDate}
          onChange={ubahFilter('targetDate')}
          className={`${kolomKecil} angka`}
        />
        <select aria-label="Mesin" value={filter.mesinId} onChange={ubahFilter('mesinId')} className={kolomKecil}>
          <option value="">Semua mesin</option>
          {daftarMesin.map((m) => (
            <option key={m.id} value={m.id}>
              {m.kode ? `[${m.kode}] ` : ''}{m.nama}
            </option>
          ))}
        </select>
        <select aria-label="Shift" value={filter.shiftId} onChange={ubahFilter('shiftId')} className={kolomKecil}>
          <option value="">Semua shift</option>
          {daftarShift.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        {canManage && (
          <button type="button" onClick={() => setModalBuka(true)} className={`${tombolUtama} ml-auto`}>
            <Plus className="size-4" aria-hidden="true" />
            Tambah Target
          </button>
        )}
      </div>

      <Kartu index={1} judul="Daftar Target Produksi" keterangan={targets.data ? `${targets.data.length} target terdaftar` : undefined}>
            <StatusData
              loading={targets.loading}
              error={targets.error}
              onCobaLagi={targets.reload}
              kosong={!targets.data?.length}
              pesanKosong="Belum ada target produksi yang ditentukan untuk filter ini."
              tinggi="h-56"
            >
              <div className="-mx-5 overflow-x-auto">
                <table className="angka w-full min-w-[36rem] border-collapse text-left text-kecil">
                  <thead>
                    <tr className="border-b border-garis text-tinta-2">
                      <th className="py-2.5 pl-5 pr-3 font-medium">Tanggal</th>
                      <th className="px-3 py-2.5 font-medium">Mesin</th>
                      <th className="px-3 py-2.5 font-medium">Produk</th>
                      <th className="px-3 py-2.5 font-medium">Shift</th>
                      <th className="px-3 py-2.5 text-right font-medium">Target Qty</th>
                      <th className="px-3 py-2.5 text-center font-medium">Dibuat Oleh</th>
                      {canManage && <th className="py-2.5 pl-3 pr-5 text-right font-medium">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-garis">
                    {targets.data?.map((t) => (
                      <tr key={t.id}>
                        <td className="whitespace-nowrap py-3 pl-5 pr-3 font-semibold">
                          {tanggalPendek(t.target_date)}
                        </td>
                        <td className="px-3 py-3">
                          <span className="font-semibold text-tinta">{t.mesin?.name || `Mesin #${t.mesin_id}`}</span>
                          <span className="block text-[11px] text-tinta-2">{t.mesin?.code}</span>
                        </td>
                        <td className="px-3 py-3">
                          <span className="font-medium text-tinta">{t.product?.name || `Produk #${t.product_id}`}</span>
                          <span className="block text-[11px] text-tinta-2">{t.product?.sku}</span>
                        </td>
                        <td className="px-3 py-3">{t.shift?.name || `Shift ${t.shift_id}`}</td>
                        <td className="px-3 py-3 text-right font-extrabold text-sinyal">
                          {angka(t.target_quantity)} pcs
                        </td>
                        <td className="px-3 py-3 text-center text-tinta-2">
                          {t.creator?.full_name || t.creator?.username || '-'}
                        </td>
                        {canManage && (
                          <td className="py-3 pl-3 pr-5 text-right">
                            <button
                              type="button"
                              onClick={() => hapus(t.id)}
                              className="rounded-lg p-1.5 text-tinta-2 hover:bg-andon-merah/10 hover:text-andon-merah"
                              title="Hapus Target"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </StatusData>
          </Kartu>

      {canManage && (
        <Modal
          buka={modalBuka}
          onTutup={() => setModalBuka(false)}
          judul="Buat Target Produksi"
          deskripsi="Tentukan target output per mesin, produk, dan shift."
        >
          <FormTarget
            daftarMesin={daftarMesin}
            daftarProduk={daftarProduk}
            daftarShift={daftarShift}
            onTersimpan={() => {
              setModalBuka(false);
              targets.reload();
            }}
          />
        </Modal>
      )}
    </>
  );
}

function FormTarget({ daftarMesin, daftarProduk, daftarShift, onTersimpan }) {
  const awal = () => ({
    mesin_id: '',
    product_id: '',
    shift_id: '',
    target_date: hariIni(),
    target_quantity: '',
  });

  const [form, setForm] = useState(awal);
  const [salah, setSalah] = useState({});
  const [menyimpan, setMenyimpan] = useState(false);
  const ubah = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    if (daftarMesin?.length && !form.mesin_id) setForm((f) => ({ ...f, mesin_id: String(daftarMesin[0].id) }));
    if (daftarProduk?.length && !form.product_id) setForm((f) => ({ ...f, product_id: String(daftarProduk[0].id) }));
    if (daftarShift?.length && !form.shift_id) setForm((f) => ({ ...f, shift_id: String(daftarShift[0].id) }));
  }, [daftarMesin, daftarProduk, daftarShift]);

  const kirim = async (e) => {
    e.preventDefault();
    const s = {};
    if (!form.mesin_id) s.mesin_id = 'Pilih mesin.';
    if (!form.product_id) s.product_id = 'Pilih produk.';
    if (!form.shift_id) s.shift_id = 'Pilih shift.';
    if (!form.target_quantity || Number(form.target_quantity) <= 0) {
      s.target_quantity = 'Target kuantitas harus angka positif.';
    }

    setSalah(s);
    if (Object.keys(s).length) return;

    setMenyimpan(true);
    try {
      await postTarget({
        mesin_id: Number(form.mesin_id),
        product_id: Number(form.product_id),
        shift_id: Number(form.shift_id),
        target_date: form.target_date,
        target_quantity: Number(form.target_quantity),
      });

      toast.success('Target produksi berhasil disimpan ke backend');
      setForm((f) => ({ ...f, target_quantity: '' }));
      onTersimpan();
    } catch (err) {
      toast.error('Gagal menyimpan target', { description: err.message });
    } finally {
      setMenyimpan(false);
    }
  };

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
        <Bidang label="Mesin" id="t-mesin" salah={salah.mesin_id}>
          <select id="t-mesin" value={form.mesin_id} onChange={ubah('mesin_id')} className={kolom}>
            {daftarMesin.map((m) => (
              <option key={m.id} value={m.id}>
                {m.kode ? `[${m.kode}] ` : ''}{m.nama}
              </option>
            ))}
          </select>
        </Bidang>

        <Bidang label="Produk" id="t-produk" salah={salah.product_id}>
          <select id="t-produk" value={form.product_id} onChange={ubah('product_id')} className={kolom}>
            {daftarProduk.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} — {p.name}
              </option>
            ))}
          </select>
        </Bidang>

        <Bidang label="Shift Kerja" id="t-shift" salah={salah.shift_id}>
          <select id="t-shift" value={form.shift_id} onChange={ubah('shift_id')} className={kolom}>
            {daftarShift.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.start_time}-{s.end_time})
              </option>
            ))}
          </select>
        </Bidang>

        <Bidang label="Tanggal Rencana" id="t-tgl">
          <input id="t-tgl" type="date" value={form.target_date} onChange={ubah('target_date')} className={`${kolom} angka`} />
        </Bidang>

        <Bidang label="Target Kuantitas (pcs)" id="t-qty" salah={salah.target_quantity}>
          <input
            id="t-qty"
            type="number"
            min="1"
            value={form.target_quantity}
            onChange={ubah('target_quantity')}
            placeholder="Contoh: 1000"
            className={`${kolom} angka`}
          />
        </Bidang>

        <button type="submit" disabled={menyimpan} className={`${tombolUtama} w-full`}>
          <Plus className="size-4" aria-hidden="true" />
          {menyimpan ? 'Menyimpan Target…' : 'Simpan Target'}
        </button>
      </form>
  );
}
