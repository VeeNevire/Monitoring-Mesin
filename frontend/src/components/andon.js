// Warna andon dipakai HANYA untuk status mesin dan klasifikasi OEE.
export const LAMPU = {
  hijau: 'bg-andon-hijau',
  kuning: 'bg-andon-kuning',
  merah: 'bg-andon-merah',
  biru: 'bg-sinyal',
};

export const STATUS_MESIN = {
  // Indonesian keys (frontend mock legacy)
  jalan: { tingkat: 'hijau', label: 'Jalan' },
  berhenti: { tingkat: 'merah', label: 'Berhenti' },
  maintenance: { tingkat: 'kuning', label: 'Maintenance' },
  idle: { tingkat: 'kuning', label: 'Idle' },

  // Backend Enum keys (MachineStatus)
  RUNNING: { tingkat: 'hijau', label: 'Jalan' },
  IDLE: { tingkat: 'kuning', label: 'Idle' },
  DOWNTIME: { tingkat: 'merah', label: 'Berhenti' },
  MAINTENANCE: { tingkat: 'kuning', label: 'Maintenance' },
};

export const isMesinBerhenti = (s) => s === 'berhenti' || s === 'DOWNTIME';
export const isMesinJalan = (s) => s === 'jalan' || s === 'RUNNING';
export const isMesinMaintenance = (s) => s === 'maintenance' || s === 'MAINTENANCE';
export const isMesinIdle = (s) => s === 'idle' || s === 'IDLE';
