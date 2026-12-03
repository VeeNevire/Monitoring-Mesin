import { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Dialog modal reusable untuk form CRUD agar tabel dapat tampil penuh.
 */
export default function Modal({ buka, onTutup, judul, deskripsi, children, lebar = 'max-w-lg' }) {
  useEffect(() => {
    if (!buka) return;
    const tangani = (e) => {
      if (e.key === 'Escape') onTutup?.();
    };
    window.addEventListener('keydown', tangani);
    return () => window.removeEventListener('keydown', tangani);
  }, [buka, onTutup]);

  if (!buka) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-judul"
      onClick={(e) => {
        if (e.target === e.currentTarget) onTutup?.();
      }}
    >
      <div className={`flex max-h-[90svh] w-full ${lebar} flex-col overflow-hidden rounded-kartu border border-garis bg-putih shadow-xl`}>
        <div className="flex items-start justify-between gap-4 border-b border-garis px-6 py-4">
          <div className="min-w-0">
            <h2 id="modal-judul" className="text-[16px] font-extrabold font-stretch-semi-expanded text-tinta">
              {judul}
            </h2>
            {deskripsi && <p className="mt-0.5 text-kecil text-tinta-2">{deskripsi}</p>}
          </div>
          <button
            type="button"
            onClick={onTutup}
            aria-label="Tutup modal"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-tinta-2 hover:bg-permukaan hover:text-tinta"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
