import Lampu from '../Lampu';
import { isMesinJalan, isMesinBerhenti, isMesinMaintenance, isMesinIdle } from '../andon';

// Ringkasan status mesin di bar atas: jumlah mesin per warna andon.
export default function StatusLini({ daftarMesin = [] }) {
  const jalan = daftarMesin.filter((m) => isMesinJalan(m.status)).length;
  const berhenti = daftarMesin.filter((m) => isMesinBerhenti(m.status)).length;
  const perhatian = daftarMesin.filter((m) => isMesinMaintenance(m.status) || isMesinIdle(m.status)).length;

  const butir = [
    ['hijau', jalan, 'jalan'],
    ['merah', berhenti, 'berhenti'],
    ['kuning', perhatian, 'idle/maint'],
  ];

  if (!daftarMesin.length) return null;

  return (
    <p className="angka hidden h-10 items-center gap-4 rounded-xl border border-garis bg-putih px-3.5 text-[12px] md:flex" aria-label="Status mesin">
      {butir.map(([warna, n, label]) => (
        <span key={label} className="flex items-center gap-1.5">
          <Lampu tingkat={warna} />
          <span className="font-semibold">{n}</span>
          <span className="text-tinta-2">{label}</span>
        </span>
      ))}
    </p>
  );
}
