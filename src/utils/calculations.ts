import type {
  PeriodData,
  PeriodKey,
  PersistedAppData,
  PredicateInfo,
  StudentPeriodRecord,
  SubjectCalculation,
  SubjectMaster,
  TPItem,
} from '../types/erapor';

export const PERIOD_META: Record<
  PeriodKey,
  {
    short: string;
    fullName: string;
    reportTitle: string;
    semesterText: string;
    signDate: string;
    hint: string;
    formulaText: string;
  }
> = {
  PTS: {
    short: 'PTS',
    fullName: 'Penilaian Tengah Semester (PTS)',
    reportTitle: 'LAPORAN HASIL BELAJAR TENGAH SEMESTER (PTS)',
    semesterText: '1 (Ganjil) · Tengah Semester',
    signDate: 'Sukatani, 10 Oktober 2026',
    hint: 'Periode PTS · Mengolah nilai murni asesmen tengah semester.',
    formulaText: 'Rumus Nilai Akhir PTS = 100% Rata-rata TP aktif.',
  },
  PAS: {
    short: 'PAS',
    fullName: 'Penilaian Akhir Semester (PAS)',
    reportTitle: 'LAPORAN HASIL BELAJAR AKHIR SEMESTER (PAS)',
    semesterText: '1 (Ganjil) · Akhir Semester',
    signDate: 'Sukatani, 19 Desember 2026',
    hint: 'Periode PAS Terkoneksi · 30% Nilai PTS + 70% Nilai PAS.',
    formulaText: 'Rumus Nilai Akhir PAS = (30% × PTS) + (70% × PAS).',
  },
  PAT: {
    short: 'PAT',
    fullName: 'Penilaian Akhir Tahun (PAT)',
    reportTitle: 'LAPORAN HASIL BELAJAR AKHIR TAHUN (PAT)',
    semesterText: '2 (Genap) · Akhir Tahun Pelajaran',
    signDate: 'Sukatani, 19 Juni 2027',
    hint: 'Periode PAT (Semester Genap) · 20% PTS + 30% PAS + 50% PAT + Keputusan Kenaikan Kelas.',
    formulaText: 'Rumus Nilai Akhir PAT = (20% × PTS) + (30% × PAS) + (50% × PAT).',
  },
};

export const ADMIN_CREDENTIALS = {
  username: 'admin.sekolah',
  password: '123456',
  name: 'Administrator Sekolah',
};

export const WALAS_CREDENTIALS = {
  username: 'walas.x1',
  password: '123456',
  name: 'Siti Aminah, S.Pd.',
  className: 'X-1',
};

export const createDefaultTPs = (): TPItem[] => [
  { id: 'tp1', title: 'menganalisis dan mempraktikkan latihan kebugaran jasmani terkait kesehatan' },
  { id: 'tp2', title: 'menerapkan keterampilan gerak spesifik dalam permainan bola besar' },
  { id: 'tp3', title: 'mempraktikkan kombinasi gerak dasar atletik dan senam lantai' },
  { id: 'tp4', title: 'menerapkan pola perilaku hidup sehat dan pencegahan cedera' },
  { id: 'tp5', title: 'menunjukkan sikap sportivitas, kerja sama tim, dan kepemimpinan' },
];

export function createDefaultStudentRecord(
  tps: TPItem[],
  subjects: SubjectMaster[]
): StudentPeriodRecord {
  const pjok: Record<string, number> = {};
  for (let i = 0; i < tps.length; i++) {
    pjok[tps[i].id] = 85;
  }
  const other: Record<string, number | null> = {};
  for (let i = 0; i < subjects.length; i++) {
    if (subjects[i].key !== 'pjok') {
      other[subjects[i].key] = 82;
    }
  }
  return {
    pjok,
    other,
    att: { s: 0, i: 0, a: 0 },
    note: 'Capaian belajar berjalan dengan baik.',
    promotion: 'Naik ke Kelas XI',
    kokurikuler: {
      tema: 'Kebekerjaan & Budaya Kerja Industri',
      predikat: 'B (Baik)',
      catatan: 'Aktif berkolaborasi dalam projek kokurikuler.',
    },
    ekskul: {
      nama: 'Pramuka',
      predikat: 'Baik',
      keterangan: 'Aktif mengikuti latihan rutin.',
    },
    pkl: {
      dudi: '-',
      nilai: null,
      keterangan: 'Belum terjadwal PKL.',
    },
  };
}

export function normalizeStudentRecord(
  existing: Partial<StudentPeriodRecord> | undefined,
  tps: TPItem[],
  subjects: SubjectMaster[]
): StudentPeriodRecord {
  if (!existing) return createDefaultStudentRecord(tps, subjects);
  const base = createDefaultStudentRecord(tps, subjects);
  return {
    pjok: { ...base.pjok, ...(existing.pjok ?? {}) },
    other: { ...base.other, ...(existing.other ?? {}) },
    att: existing.att ?? base.att,
    note: existing.note ?? base.note,
    promotion: existing.promotion || base.promotion,
    kokurikuler: existing.kokurikuler
      ? { ...base.kokurikuler, ...existing.kokurikuler }
      : base.kokurikuler,
    ekskul: existing.ekskul ? { ...base.ekskul, ...existing.ekskul } : base.ekskul,
    pkl: existing.pkl ? { ...base.pkl, ...existing.pkl } : base.pkl,
  };
}

export function buildDefaultData(): PersistedAppData {
  const defaultSubjects: SubjectMaster[] = [
    { key: 'pai', shortName: 'PAI', name: 'Pendidikan Agama Islam', teacher: 'Ust. Mahmud, S.Ag.', kkm: 75 },
    { key: 'bindo', shortName: 'B. Indo', name: 'Bahasa Indonesia', teacher: 'Rina Marlina, M.Pd.', kkm: 75 },
    { key: 'mtk', shortName: 'MTK', name: 'Matematika', teacher: 'Dedi Kurniawan, S.Pd.', kkm: 70 },
    { key: 'bing', shortName: 'B. Ing', name: 'Bahasa Inggris', teacher: 'Nadia Putri, S.Pd.', kkm: 72 },
    { key: 'pjok', shortName: 'PJOK', name: 'Pendidikan Jasmani, Olahraga & Kesehatan', teacher: 'Rizky Pratama, S.Pd.', kkm: 75 },
    { key: 'inf', shortName: 'Inf', name: 'Informatika', teacher: 'Angga Martiawan, S.Kom.', kkm: 75 },
  ];

  const defaultStudents = [
    { id: 'S01', nisn: '0084129011', name: 'Aditya Nugraha', className: 'X-1' },
    { id: 'S02', nisn: '0084129012', name: 'Alya Zahra Ramadhani', className: 'X-1' },
    { id: 'S03', nisn: '0084129013', name: 'Bagas Prakoso', className: 'X-1' },
    { id: 'S04', nisn: '0084129014', name: 'Citra Dewi Lestari', className: 'X-1' },
    { id: 'S05', nisn: '0084129015', name: 'Dimas Saputra', className: 'X-1' },
    { id: 'S06', nisn: '0084129016', name: 'Fitriani Khairunnisa', className: 'X-1' },
  ];

  const makeRecords = (tps: TPItem[]) => {
    const records: Record<string, StudentPeriodRecord> = {};
    for (const s of defaultStudents) {
      records[s.id] = createDefaultStudentRecord(tps, defaultSubjects);
    }
    return records;
  };

  const tpsPTS = createDefaultTPs();
  const tpsPAS = createDefaultTPs();
  const tpsPAT = createDefaultTPs();

  return {
    schoolSettings: {
      schoolName: 'SMK EKUINTEK SUKATANI',
      schoolAddress: 'Jl. Raya Sukatani No. 45, Kab. Bekasi',
      logoUrl: '',
      principalName: 'Drs. H. Ahmad Fauzi, M.Pd.',
      principalNip: 'NIP. 19720514 199802 1 003',
      ttdPrincipalUrl: '',
      datePTS: 'Sukatani, 10 Oktober 2026',
      datePAS: 'Sukatani, 19 Desember 2026',
      datePAT: 'Sukatani, 19 Juni 2027',
    },
    teacherAccounts: [
      {
        id: 'TCH-1',
        name: 'Rizky Pratama, S.Pd.',
        username: 'guru.pjok',
        password: '123456',
        allowedMapels: ['pjok'],
        allowedClasses: ['X-1'],
      },
      {
        id: 'TCH-2',
        name: 'Angga Martiawan, S.Kom.',
        username: 'guru.etika',
        password: '123456',
        allowedMapels: ['inf'],
        allowedClasses: ['X-1', 'X-2'],
      },
    ],
    classesMaster: [
      { id: 'CLS-X1', name: 'X-1', walas: 'Siti Aminah, S.Pd.' },
      { id: 'CLS-X2', name: 'X-2', walas: 'Bambang Wijaya, S.Pd.' },
    ],
    studentsBase: defaultStudents,
    subjectsMaster: defaultSubjects,
    periods: {
      PTS: {
        subjectStatus: { pai: 'final', bindo: 'final', mtk: 'final', bing: 'final', pjok: 'draft', inf: 'empty' },
        tps: tpsPTS,
        records: makeRecords(tpsPTS),
      },
      PAS: {
        subjectStatus: { pai: 'final', bindo: 'final', mtk: 'final', bing: 'final', pjok: 'final', inf: 'final' },
        tps: tpsPAS,
        records: makeRecords(tpsPAS),
      },
      PAT: {
        subjectStatus: { pai: 'final', bindo: 'final', mtk: 'draft', bing: 'final', pjok: 'draft', inf: 'empty' },
        tps: tpsPAT,
        records: makeRecords(tpsPAT),
      },
    },
  };
}

export function getPredicateInfo(score: number | null | undefined, kkm: number): PredicateInfo {
  if (score === null || score === undefined || Number.isNaN(score)) {
    return {
      letter: '-',
      status: 'Kosong',
      isPassed: false,
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    };
  }
  const s = Number(score);
  const k = Number(kkm);
  if (s < k) {
    return {
      letter: 'D',
      status: 'Di Bawah KKM',
      isPassed: false,
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }
  if (s === k) {
    return {
      letter: 'C',
      status: 'Tuntas (KKM)',
      isPassed: true,
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }
  const step = (100 - k) / 3;
  if (s >= k + 2 * step) {
    return {
      letter: 'A',
      status: 'Sangat Baik',
      isPassed: true,
      badgeClass: 'bg-emerald-600 text-white border-emerald-700',
    };
  }
  if (s >= k + step) {
    return {
      letter: 'B',
      status: 'Baik',
      isPassed: true,
      badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    };
  }
  return {
    letter: 'C',
    status: 'Tuntas',
    isPassed: true,
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-200',
  };
}

export function calculateSubjectForPeriod(
  studentId: string,
  subjKey: string,
  periodKey: PeriodKey,
  periods: Record<PeriodKey, PeriodData>
): SubjectCalculation {
  const pData = periods[periodKey];
  const rec = pData.records[studentId];

  if (subjKey === 'pjok') {
    const tps = pData.tps;
    if (!tps.length) {
      return { ptsScore: null, pasScore: null, finalScore: 0, description: 'Belum ada TP aktif.' };
    }
    let sum = 0;
    let bestScore = -1;
    let worstScore = 101;
    let bestTitle = tps[0].title;
    let worstTitle = tps[0].title;

    for (let i = 0; i < tps.length; i++) {
      const tp = tps[i];
      const val = Number(rec?.pjok?.[tp.id] ?? 85);
      sum += val;
      if (val > bestScore) {
        bestScore = val;
        bestTitle = tp.title;
      }
      if (val < worstScore) {
        worstScore = val;
        worstTitle = tp.title;
      }
    }

    const rawAvg = Math.round(sum / tps.length);
    const desc = `Sangat baik dalam ${bestTitle}; perlu penguatan pada ${worstTitle}.`;

    if (periodKey === 'PTS') {
      return { ptsScore: rawAvg, pasScore: null, finalScore: rawAvg, description: desc };
    }

    const ptsRes = calculateSubjectForPeriod(studentId, 'pjok', 'PTS', periods);
    const ptsVal = ptsRes.finalScore ?? 0;

    if (periodKey === 'PAS') {
      return {
        ptsScore: ptsVal,
        pasScore: null,
        finalScore: Math.round(0.3 * ptsVal + 0.7 * rawAvg),
        description: desc,
      };
    }

    const pasRes = calculateSubjectForPeriod(studentId, 'pjok', 'PAS', periods);
    const pasVal = pasRes.finalScore ?? 0;
    return {
      ptsScore: ptsVal,
      pasScore: pasVal,
      finalScore: Math.round(0.2 * ptsVal + 0.3 * pasVal + 0.5 * rawAvg),
      description: desc,
    };
  }

  const cur = rec?.other?.[subjKey] ?? null;
  const ptsVal = periods.PTS.records[studentId]?.other?.[subjKey] ?? null;
  const pasVal = periods.PAS.records[studentId]?.other?.[subjKey] ?? null;

  if (periodKey === 'PTS') {
    return {
      ptsScore: cur,
      pasScore: null,
      finalScore: cur,
      description: cur !== null ? 'Capaian kompetensi sesuai tujuan pembelajaran.' : 'Belum ada nilai.',
    };
  }
  if (periodKey === 'PAS') {
    const f = ptsVal !== null && cur !== null ? Math.round(0.3 * ptsVal + 0.7 * cur) : cur;
    return {
      ptsScore: ptsVal,
      pasScore: null,
      finalScore: f,
      description: f !== null ? 'Capaian semester ganjil terintegrasi PTS dan PAS.' : 'Menunggu nilai PAS.',
    };
  }
  const f =
    ptsVal !== null && pasVal !== null && cur !== null
      ? Math.round(0.2 * ptsVal + 0.3 * pasVal + 0.5 * cur)
      : cur;
  return {
    ptsScore: ptsVal,
    pasScore: pasVal,
    finalScore: f,
    description: f !== null ? 'Capaian akhir tahun terintegrasi PTS, PAS, dan PAT.' : 'Menunggu nilai PAT.',
  };
}

/**
 * Compress uploaded image (school logo / signature) on client side to avoid
 * storing multi-megabyte data URLs in browser storage or Supabase.
 */
export function compressImageFile(file: File, maxDimension = 360): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca gambar'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        // Preserve transparency for logos/signatures using PNG if original is PNG/WebP
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/webp';
        resolve(canvas.toDataURL(outputType, 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
