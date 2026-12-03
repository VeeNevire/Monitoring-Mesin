import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useOutletContext } from 'react-router-dom';
import dayjs from 'dayjs';
import { OctagonAlert, Wrench, Play, Pause, Cog, Plus } from 'lucide-react';
import { toast } from 'sonner';
import usePolling from '../hooks/usePolling';
import { getDowntime, getDowntimeReasons, getMesin, getOEE, getShifts, postDowntime, putDowntime, putMesin } from '../services/api';
import KepalaHalaman from '../components/KepalaHalaman';
import StatusMesin from '../components/StatusMesin';
import KartuOEE from '../components/KartuOEE';
import TabelDowntime from '../components/TabelDowntime';
import Kartu from '../components/Kartu';
import BadgeStatus from '../components/BadgeStatus';
import StatusData from '../components/StatusData';
import { Bidang, kolom, tombolGaris, tombolUtama } from '../components/Form';
import { isMesinBerhenti, isMesinJalan, isMesinMaintenance } from '../components/andon';
import { shiftSekarang } from '../utils/waktu';

const INTERVAL = 15000;
const sekarang = () => dayjs().format('YYYY-MM-DDTHH:mm:ss');

export default function Mesin() {
  const lokasi = useLocation();
  const { segarkanShell, peran } = useOutletContext() ?? {};
  const mesin = usePolling(getMesin, INTERVAL);
  const oee = usePolling(getOEE, INTERVAL);

  // Pilihan manual berlaku untuk kunjungan ini; tautan dari pencarian/pemberitahuan membawa state.mesinId.
  const [pilihanManual, setPilihanManual] = useState({ kunci: null, id: null });
  const setPilihan = (id) => setPilihanManual({ kunci: lokasi.key, id });
  const [lingkup, setLingkup] = useState('mesin');

  const pilihan = pilihanManual.kunci === lokasi.key ? pilihanManual.id : null;
  const idTerpilih = pilihan ?? lokasi.state?.mesinId ?? mesin.data?.[0]?.id ?? null;
  const terpilih = mesin.data?.find((m) => m.id === idTerpilih) ?? null;

  const muatDowntime = useCallback(
    () => (lingkup === 'mesin' && idTerpilih ? getDowntime({ mesin_id: idTerpilih }) : getDowntime()),
    [lingkup, idTerpilih],
  );
  const downtime = usePolling(muatDowntime, INTERVAL);

  const segarkan = () => {
    mesin.reload();
    downtime.reload();
    segarkanShell?.();
  };

  const tutupDowntime = async (d) => {
    try {
      await putDowntime(d.id, {
        selesai: sekarang(),
        action_taken: d.action_taken || 'Perbaikan selesai dan mesin telah berjalan kembali.',
      });
      toast.success('Downtime ditutup', { description: `${d.nama_mesin} tercatat kembali berjalan (RUNNING).` });
      segarkan();
    } catch (e) {
      toast.error('Downtime gagal ditutup', { description: e.message });
    }
  };

  const oeeMesin = oee.data?.per_mesin?.find((o) => o.mesin_id === idTerpilih);

  return (
    <>
      <KepalaHalaman
        judul="Mesin"
        deskripsi="Pilih mesin untuk memantau detail operasional, mengubah status, atau mencatat downtime."
        aksi={
          (peran === 'ADMIN' || peran === 'SUPERVISOR') && (
            <Link to="/master?tab=mesin" className={tombolGaris}>
              <Cog className="size-4" />
              Kelola Master Mesin
            </Link>
          )
        }
      />

      <StatusMesin
        index={0}
        daftarMesin={mesin.data}
        oeePerMesin={oee.data?.per_mesin}
        terpilih={idTerpilih}
        onPilih={setPilihan}
        loading={mesin.loading}
        error={mesin.error}
        onCobaLagi={mesin.reload}
      />

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Kartu index={1} judul="Detail mesin">
            <StatusData loading={mesin.loading} error={mesin.error} onCobaLagi={mesin.reload} kosong={!terpilih} pesanKosong="Pilih mesin di atas." tinggi="h-64">
              {terpilih && <DetailMesin key={terpilih.id} mesin={terpilih} peran={peran} onBerubah={segarkan} />}
            </StatusData>
          </Kartu>
        </div>
        <div className="lg:col-span-5">
          <KartuOEE
            index={2}
            {...(oeeMesin ?? {})}
            judul={`OEE ${terpilih?.nama ?? terpilih?.name ?? 'mesin'}`}
            keterangan="Kinerja operasional shift berjalan."
            loading={oee.loading}
            error={oee.error}
            onCobaLagi={oee.reload}
          />
        </div>
        <div className="lg:col-span-12">
          <TabelDowntime
            index={3}
            judul="Riwayat downtime"
            keterangan={lingkup === 'mesin' && terpilih ? (terpilih.nama || terpilih.name) : 'Semua mesin'}
            data={downtime.data}
            onTutup={tutupDowntime}
            loading={downtime.loading}
            error={downtime.error}
            onCobaLagi={downtime.reload}
            aksi={
              <div role="radiogroup" aria-label="Tampilkan downtime" className="flex rounded-full bg-abu p-1 text-kecil font-semibold">
                {[
                  ['mesin', 'Mesin ini'],
                  ['semua', 'Semua mesin'],
                ].map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={lingkup === v}
                    onClick={() => setLingkup(v)}
                    className={`rounded-full px-3.5 py-1 ${lingkup === v ? 'bg-putih text-tinta shadow-sm' : 'text-tinta-2 hover:text-tinta'}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            }
          />
        </div>
      </div>
    </>
  );
}

function DetailMesin({ mesin, peran, onBerubah }) {
  const [reasons, setReasons] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [form, setForm] = useState({
    reason_id: '',
    shift_id: String(shiftSekarang()),
    mulai: dayjs().format('HH:mm'),
    alasan: '',
  });
  const [salah, setSalah] = useState(null);
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    getDowntimeReasons().then((list) => {
      setReasons(list || []);
      if (list?.length && !form.reason_id) {
        setForm((f) => ({ ...f, reason_id: String(list[0].id) }));
      }
    });
    getShifts().then((list) => setShifts(list || []));
  }, []);

  const ubahStatus = async (status) => {
    setSibuk(true);
    try {
      await putMesin(mesin.id, { status });
      toast.success(`Status mesin diubah ke ${status}`, { description: mesin.nama || mesin.name });
      onBerubah();
    } catch (e) {
      toast.error('Status gagal diubah', { description: e.message });
    } finally {
      setSibuk(false);
    }
  };

  const catat = async (e) => {
    e.preventDefault();
    if (!form.reason_id) {
      setSalah('Pilih kategori penyebab downtime.');
      return;
    }
    setSalah(null);
    setSibuk(true);
    try {
      const jamMulai = form.mulai || dayjs().format('HH:mm');
      const startIso = `${dayjs().format('YYYY-MM-DD')}T${jamMulai}:00`;

      await postDowntime({
        mesin_id: mesin.id,
        reason_id: Number(form.reason_id),
        shift_id: form.shift_id ? Number(form.shift_id) : undefined,
        start_time: new Date(startIso).toISOString(),
        action_taken: form.alasan.trim() || undefined,
      });

      toast.success('Downtime berhasil dicatat', { description: `${mesin.nama || mesin.name} otomatis beralih ke status DOWNTIME.` });
      setForm((f) => ({ ...f, alasan: '' }));
      onBerubah();
    } catch (err) {
      toast.error('Downtime gagal dicatat', { description: err.message });
    } finally {
      setSibuk(false);
    }
  };

  const berhenti = isMesinBerhenti(mesin.status);
  const jalan = isMesinJalan(mesin.status);
  const maintenance = isMesinMaintenance(mesin.status);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-h3 font-extrabold font-stretch-semi-expanded">{mesin.nama || mesin.name}</p>
          <div className="mt-2 flex items-center gap-2">
            <BadgeStatus status={mesin.status} />
            <span className="text-[12px] text-tinta-2 font-mono">({mesin.status})</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {jalan && (
            <button type="button" disabled={sibuk} onClick={() => ubahStatus('MAINTENANCE')} className={tombolGaris}>
              <Wrench className="size-3.5" aria-hidden="true" />
              Mulai maintenance
            </button>
          )}
          {maintenance && (
            <button type="button" disabled={sibuk} onClick={() => ubahStatus('RUNNING')} className={tombolGaris}>
              <Play className="size-3.5" aria-hidden="true" />
              Selesai maintenance (RUNNING)
            </button>
          )}
          {mesin.status === 'IDLE' && (
            <button type="button" disabled={sibuk} onClick={() => ubahStatus('RUNNING')} className={tombolGaris}>
              <Play className="size-3.5" aria-hidden="true" />
              Jalankan Mesin (RUNNING)
            </button>
          )}
          {jalan && (
            <button type="button" disabled={sibuk} onClick={() => ubahStatus('IDLE')} className={tombolGaris}>
              <Pause className="size-3.5" aria-hidden="true" />
              Set Idle
            </button>
          )}
        </div>
      </div>

      <dl className="angka mt-5 grid grid-cols-2 gap-3 border-y border-garis py-4 text-kecil">
        <div>
          <dt className="text-tinta-2">Kode</dt>
          <dd className="m-0 font-semibold">{mesin.kode || mesin.code}</dd>
        </div>
        <div>
          <dt className="text-tinta-2">Kapasitas Desain</dt>
          <dd className="m-0 font-semibold">{mesin.kapasitas_per_jam} pcs/jam</dd>
        </div>
      </dl>

      {berhenti ? (
        <div className="mt-5 rounded-2xl bg-andon-merah/[0.06] p-4 text-kecil">
          <div className="flex items-start gap-3">
            <OctagonAlert className="mt-0.5 size-4 shrink-0 text-andon-merah" aria-hidden="true" />
            <div>
              <p className="font-semibold text-andon-merah">Mesin sedang mengalami DOWNTIME terbuka.</p>
              <p className="mt-1 text-tinta-2">
                Setelah perbaikan selesai di lantai produksi, klik tombol <span className="font-semibold text-tinta">"Selesaikan downtime"</span> di tabel riwayat di bawah. Sistem akan mencatat waktu selesai, menghitung durasi, dan mengembalikan status mesin ke RUNNING.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={catat} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
          <p className="font-semibold sm:col-span-2">Catat Mesin Berhenti (Lapor Downtime)</p>

          <Bidang label="Penyebab Downtime (Kategori Master)" id="d-reason" className="sm:col-span-2">
            <select
              id="d-reason"
              value={form.reason_id}
              onChange={(e) => setForm((f) => ({ ...f, reason_id: e.target.value }))}
              className={kolom}
            >
              {reasons.map((r) => (
                <option key={r.id} value={r.id}>
                  [{r.code}] {r.category} — {r.description}
                </option>
              ))}
            </select>
          </Bidang>

          <Bidang label="Waktu Mulai Berhenti" id="d-mulai">
            <input
              id="d-mulai"
              type="time"
              value={form.mulai}
              onChange={(e) => setForm((f) => ({ ...f, mulai: e.target.value }))}
              className={`${kolom} angka`}
            />
          </Bidang>

          <Bidang label="Shift Kerja" id="d-shift">
            <select
              id="d-shift"
              value={form.shift_id}
              onChange={(e) => setForm((f) => ({ ...f, shift_id: e.target.value }))}
              className={kolom}
            >
              {shifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.start_time}-{s.end_time})
                </option>
              ))}
            </select>
          </Bidang>

          <Bidang label="Catatan / Gejala Kerusakan" id="d-alasan" salah={salah} className="sm:col-span-2">
            <input
              id="d-alasan"
              type="text"
              value={form.alasan}
              onChange={(e) => setForm((f) => ({ ...f, alasan: e.target.value }))}
              placeholder="Contoh: Sensor tekanan hidrolik error, valve macet"
              className={kolom}
            />
          </Bidang>

          <div className="sm:col-span-2">
            <button type="submit" disabled={sibuk} className={tombolUtama}>
              {sibuk ? 'Menyimpan ke Backend…' : 'Catat Downtime ke Backend'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
