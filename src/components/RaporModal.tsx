import { ChevronLeft, ChevronRight, Printer, X } from 'lucide-react';
import type {
  ClassMaster,
  PeriodData,
  PeriodKey,
  SchoolSettings,
  Student,
  SubjectMaster,
} from '../types/erapor';
import {
  calculateSubjectForPeriod,
  getPredicateInfo,
  normalizeStudentRecord,
  PERIOD_META,
} from '../utils/calculations';

interface RaporModalProps {
  studentId: string | null;
  classStudents: Student[];
  periodKey: PeriodKey;
  schoolSettings: SchoolSettings;
  subjectsMaster: SubjectMaster[];
  classesMaster: ClassMaster[];
  periods: Record<PeriodKey, PeriodData>;
  defaultWalasName: string;
  onSelectStudent: (id: string) => void;
  onClose: () => void;
}

export function RaporModal({
  studentId,
  classStudents,
  periodKey,
  schoolSettings,
  subjectsMaster,
  classesMaster,
  periods,
  defaultWalasName,
  onSelectStudent,
  onClose,
}: RaporModalProps) {
  if (!studentId) return null;

  const currentIdx = classStudents.findIndex((s) => s.id === studentId);
  const student = currentIdx >= 0 ? classStudents[currentIdx] : null;
  if (!student) return null;

  const meta = PERIOD_META[periodKey];
  const pData = periods[periodKey];
  const rec = normalizeStudentRecord(pData.records[student.id], pData.tps, subjectsMaster);
  const clsObj = classesMaster.find((c) => c.name === student.className);
  const walasName = clsObj?.walas || defaultWalasName;
  const signDate =
    periodKey === 'PTS'
      ? schoolSettings.datePTS
      : periodKey === 'PAS'
      ? schoolSettings.datePAS
      : schoolSettings.datePAT;

  const prevStudent = currentIdx > 0 ? classStudents[currentIdx - 1] : null;
  const nextStudent =
    currentIdx >= 0 && currentIdx < classStudents.length - 1 ? classStudents[currentIdx + 1] : null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/65 backdrop-blur-xs p-2 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau Laporan Hasil Belajar"
    >
      <div className="min-h-full flex items-center justify-center">
        <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-2">
          {/* Header Modal (Tidak dicetak) */}
          <div className="no-print px-4 sm:px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold truncate">
                Pratinjau Rapor · {student.name}
              </h3>
              <p className="text-xs text-slate-300">
                {meta.fullName} · Siswa {currentIdx + 1} dari {classStudents.length}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-slate-800 rounded-lg p-1">
                <button
                  type="button"
                  disabled={!prevStudent}
                  onClick={() => prevStudent && onSelectStudent(prevStudent.id)}
                  title="Siswa sebelumnya"
                  className="p-1.5 rounded-md hover:bg-slate-700 disabled:opacity-35 disabled:pointer-events-none"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={!nextStudent}
                  onClick={() => nextStudent && onSelectStudent(nextStudent.id)}
                  title="Siswa berikutnya"
                  className="p-1.5 rounded-md hover:bg-slate-700 disabled:opacity-35 disabled:pointer-events-none"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak Rapor</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition"
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:inline">Tutup</span>
              </button>
            </div>
          </div>

          {/* Area Cetak Rapor */}
          <div id="rapor-print-area" className="p-5 sm:p-10 bg-white text-slate-900 space-y-5">
            {/* Kop Sekolah */}
            <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-xl bg-slate-900 text-white flex items-center justify-center font-extrabold text-lg shrink-0 overflow-hidden border border-slate-200">
                  {schoolSettings.logoUrl ? (
                    <img
                      src={schoolSettings.logoUrl}
                      alt={schoolSettings.schoolName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain bg-white p-1"
                    />
                  ) : (
                    'SMK'
                  )}
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-700">
                    Kurikulum Merdeka
                  </p>
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                    {schoolSettings.schoolName}
                  </h2>
                  <p className="text-xs text-slate-600">{schoolSettings.schoolAddress}</p>
                </div>
              </div>
              <div className="text-right hidden sm:block">
                <span className="inline-block px-3 py-1 rounded-md border border-slate-300 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-800">
                  RAPOR {periodKey}
                </span>
              </div>
            </div>

            <div className="text-center">
              <h3 className="text-base font-bold uppercase tracking-wide underline decoration-slate-800 decoration-2 underline-offset-4">
                {meta.reportTitle}
              </h3>
            </div>

            {/* Identitas Siswa */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5 text-xs sm:text-sm bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="space-y-1">
                <div>
                  <span className="inline-block w-32 text-slate-500">Nama Peserta Didik</span>:{' '}
                  <strong>{student.name}</strong>
                </div>
                <div>
                  <span className="inline-block w-32 text-slate-500">NISN</span>:{' '}
                  <span className="font-mono tabular-nums">{student.nisn}</span>
                </div>
                <div>
                  <span className="inline-block w-32 text-slate-500">Sekolah</span>:{' '}
                  {schoolSettings.schoolName}
                </div>
              </div>
              <div className="space-y-1">
                <div>
                  <span className="inline-block w-32 text-slate-500">Kelas</span>:{' '}
                  <strong>{student.className}</strong>
                </div>
                <div>
                  <span className="inline-block w-32 text-slate-500">Periode</span>:{' '}
                  {meta.semesterText}
                </div>
                <div>
                  <span className="inline-block w-32 text-slate-500">Tahun Pelajaran</span>: 2026/2027
                </div>
              </div>
            </div>

            {/* A. Nilai Intrakurikuler */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">
                A. Capaian Nilai Mata Pelajaran
              </h4>
              <div className="overflow-x-auto border border-slate-300 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-slate-900 font-bold">
                      <th className="py-2 px-2.5 border-r border-slate-300 w-10 text-center">No</th>
                      <th className="py-2 px-3 border-r border-slate-300 w-44">Mata Pelajaran</th>
                      <th className="py-2 px-2 border-r border-slate-300 w-14 text-center">KKM</th>
                      <th className="py-2 px-2 border-r border-slate-300 w-16 text-center">Nilai</th>
                      <th className="py-2 px-2 border-r border-slate-300 w-16 text-center">Predikat</th>
                      <th className="py-2 px-3">Capaian Kompetensi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300">
                    {subjectsMaster.map((subj, idx) => {
                      const calc = calculateSubjectForPeriod(student.id, subj.key, periodKey, periods);
                      const pred = getPredicateInfo(calc.finalScore, subj.kkm);
                      return (
                        <tr key={subj.key}>
                          <td className="py-2 px-2.5 border-r border-slate-300 text-center tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-2 px-3 border-r border-slate-300 font-semibold">
                            {subj.name}
                          </td>
                          <td className="py-2 px-2 border-r border-slate-300 text-center tabular-nums">
                            {subj.kkm}
                          </td>
                          <td className="py-2 px-2 border-r border-slate-300 text-center font-extrabold tabular-nums">
                            {calc.finalScore ?? '-'}
                          </td>
                          <td className="py-2 px-2 border-r border-slate-300 text-center font-extrabold">
                            {pred.letter}
                          </td>
                          <td className="py-2 px-3 text-slate-700">{calc.description}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* B & C */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">
                  B. Kokurikuler (TA 2025/2026+)
                </h4>
                <div className="p-3 border border-slate-300 rounded-lg text-xs space-y-1 min-h-[76px]">
                  <p>
                    <strong>Tema:</strong> {rec.kokurikuler.tema || '-'}
                  </p>
                  <p>
                    <strong>Predikat:</strong> {rec.kokurikuler.predikat || '-'}
                  </p>
                  <p className="text-slate-600">{rec.kokurikuler.catatan || '-'}</p>
                </div>
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">
                  C. Praktik Kerja Lapangan (PKL)
                </h4>
                <div className="p-3 border border-slate-300 rounded-lg text-xs space-y-1 min-h-[76px]">
                  <p>
                    <strong>Tempat PKL (DUDI):</strong> {rec.pkl.dudi || '-'}
                  </p>
                  <p>
                    <strong>Nilai PKL:</strong>{' '}
                    <span className="tabular-nums">
                      {rec.pkl.nilai !== null ? rec.pkl.nilai : '-'}
                    </span>
                  </p>
                  <p className="text-slate-600">{rec.pkl.keterangan || '-'}</p>
                </div>
              </div>
            </div>

            {/* D, E, F */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">
                  D. Ekstrakurikuler
                </h4>
                <div className="p-3 border border-slate-300 rounded-lg text-xs min-h-[90px] space-y-1">
                  <p>
                    <strong>Kegiatan:</strong> {rec.ekskul.nama || '-'}
                  </p>
                  <p>
                    <strong>Predikat:</strong> {rec.ekskul.predikat || '-'}
                  </p>
                  <p className="text-slate-600">{rec.ekskul.keterangan || '-'}</p>
                </div>
              </div>
              <div className="sm:col-span-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">
                  E. Ketidakhadiran
                </h4>
                <table className="w-full border border-slate-300 text-xs rounded-lg overflow-hidden">
                  <tbody className="divide-y divide-slate-300">
                    <tr>
                      <td className="py-1.5 px-3 border-r border-slate-300">Sakit</td>
                      <td className="py-1.5 px-3 font-semibold text-right tabular-nums">
                        {rec.att.s} hari
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 border-r border-slate-300">Izin</td>
                      <td className="py-1.5 px-3 font-semibold text-right tabular-nums">
                        {rec.att.i} hari
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 border-r border-slate-300">Alpa</td>
                      <td className="py-1.5 px-3 font-semibold text-right tabular-nums">
                        {rec.att.a} hari
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="sm:col-span-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">
                  F. Catatan Wali Kelas
                </h4>
                <div className="p-3 border border-slate-300 rounded-lg bg-slate-50/70 text-xs italic text-slate-700 min-h-[90px]">
                  &ldquo;{rec.note}&rdquo;
                </div>
              </div>
            </div>

            {/* Keputusan Kenaikan Kelas (PAT) */}
            {periodKey === 'PAT' && (
              <div className="border-2 border-slate-800 rounded-xl p-3.5 bg-slate-50">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-0.5">
                  G. Keputusan Kenaikan Kelas / Kelulusan
                </p>
                <p className="text-xs sm:text-sm font-bold text-slate-900">
                  Berdasarkan pencapaian kompetensi pada semester ganjil dan genap, peserta didik ditetapkan:{' '}
                  {(rec.promotion || 'Naik ke Kelas XI').toUpperCase()}.
                </p>
              </div>
            )}

            {/* Tanda Tangan */}
            <div className="pt-4 grid grid-cols-3 gap-4 text-center text-xs">
              <div>
                <p className="text-slate-600">Mengetahui,</p>
                <p className="font-semibold text-slate-800">Orang Tua / Wali</p>
                <div className="h-14" />
                <p className="font-bold underline text-slate-800">( .................................... )</p>
              </div>
              <div>
                <p className="text-slate-600">&nbsp;</p>
                <p className="font-semibold text-slate-800">Wali Kelas</p>
                <div className="h-14" />
                <p className="font-bold underline text-slate-800">{walasName}</p>
                <p className="text-[11px] text-slate-500">{schoolSettings.schoolName}</p>
              </div>
              <div>
                <p className="text-slate-600">{signDate || meta.signDate}</p>
                <p className="font-semibold text-slate-800">Kepala Sekolah</p>
                <div className="h-14 flex items-center justify-center">
                  {schoolSettings.ttdPrincipalUrl && (
                    <img
                      src={schoolSettings.ttdPrincipalUrl}
                      alt="Tanda tangan Kepala Sekolah"
                      referrerPolicy="no-referrer"
                      className="max-h-14 object-contain"
                    />
                  )}
                </div>
                <p className="font-bold underline text-slate-800">{schoolSettings.principalName}</p>
                <p className="text-[11px] text-slate-500">
                  {schoolSettings.principalNip || schoolSettings.schoolName}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
