import { memo, useMemo, useState } from 'react';
import {
  Download,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ClassMaster,
  PeriodData,
  PeriodKey,
  Student,
  StudentPeriodRecord,
  SubjectMaster,
  SubjectStatusType,
  TeacherAccount,
  TPItem,
} from '../types/erapor';
import {
  calculateSubjectForPeriod,
  getPredicateInfo,
  normalizeStudentRecord,
  PERIOD_META,
} from '../utils/calculations';
import { NonIntraTable } from './NonIntraTable';
import { PaginationBar } from './PaginationBar';

export type GuruSection = 'guru-sec-tp' | 'guru-sec-nilai' | 'guru-sec-nonintra';

interface GuruGradeRowProps {
  student: Student;
  rowIndex: number;
  pageRowIdx: number;
  subjectKey: string;
  kkm: number;
  periodKey: PeriodKey;
  tps: TPItem[];
  periods: Record<PeriodKey, PeriodData>;
  record: StudentPeriodRecord;
  onUpdateTPScore: (studentId: string, tpId: string, val: number) => void;
  onUpdateOtherScore: (studentId: string, subjKey: string, val: number | null) => void;
}

const GuruGradeRow = memo(function GuruGradeRow({
  student,
  rowIndex,
  pageRowIdx,
  subjectKey,
  kkm,
  periodKey,
  tps,
  periods,
  record,
  onUpdateTPScore,
  onUpdateOtherScore,
}: GuruGradeRowProps) {
  const isTPSubject = subjectKey === 'pjok';
  const calc = calculateSubjectForPeriod(student.id, subjectKey, periodKey, periods);
  const pred = getPredicateInfo(calc.finalScore, kkm);

  const handleKeyNav = (e: React.KeyboardEvent<HTMLInputElement>, colKey: string) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = document.querySelector<HTMLInputElement>(
        `input[data-grade-cell="${pageRowIdx + 1}-${colKey}"]`
      );
      if (next) {
        next.focus();
        next.select();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = document.querySelector<HTMLInputElement>(
        `input[data-grade-cell="${pageRowIdx - 1}-${colKey}"]`
      );
      if (prev) {
        prev.focus();
        prev.select();
      }
    }
  };

  return (
    <tr className="hover:bg-slate-50/70 transition-colors">
      <td className="py-2.5 px-3 text-center text-slate-400 font-mono tabular-nums text-xs">
        {rowIndex}
      </td>
      <td className="py-2.5 px-3 sm:px-4 sticky left-0 bg-white z-10 border-r border-slate-100">
        <p className="font-semibold text-slate-900 text-xs sm:text-sm whitespace-nowrap">
          {student.name}
        </p>
        <p className="text-[11px] text-slate-400 font-mono tabular-nums">{student.nisn}</p>
      </td>

      {isTPSubject ? (
        tps.map((tp) => (
          <td key={tp.id} className="py-2.5 px-2 text-center">
            <input
              type="number"
              min={0}
              max={100}
              data-grade-cell={`${pageRowIdx}-${tp.id}`}
              value={record.pjok[tp.id] ?? 85}
              onKeyDown={(e) => handleKeyNav(e, tp.id)}
              onChange={(e) => {
                const raw = e.target.value;
                const val = raw === '' ? 0 : Math.max(0, Math.min(100, parseInt(raw, 10) || 0));
                onUpdateTPScore(student.id, tp.id, val);
              }}
              className="w-14 min-h-[38px] text-center font-mono font-bold tabular-nums text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </td>
        ))
      ) : (
        <td className="py-2.5 px-3 text-center">
          <input
            type="number"
            min={0}
            max={100}
            data-grade-cell={`${pageRowIdx}-single`}
            value={record.other[subjectKey] ?? ''}
            onKeyDown={(e) => handleKeyNav(e, 'single')}
            onChange={(e) => {
              const raw = e.target.value;
              const val =
                raw === '' ? null : Math.max(0, Math.min(100, parseInt(raw, 10) || 0));
              onUpdateOtherScore(student.id, subjectKey, val);
            }}
            placeholder="0-100"
            className="w-16 min-h-[38px] text-center font-mono font-bold tabular-nums text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
          />
        </td>
      )}

      <td className="py-2.5 px-3 text-center bg-slate-50/50">
        <span
          className={`inline-flex items-center justify-center w-11 h-7 rounded-lg border font-mono font-bold tabular-nums text-xs ${pred.badgeClass}`}
        >
          {calc.finalScore ?? '-'}
        </span>
      </td>
      <td className="py-2.5 px-3 text-center bg-slate-50/50">
        <span
          className={`inline-flex items-center justify-center px-2 py-0.5 rounded-md border text-xs font-bold ${pred.badgeClass}`}
        >
          {pred.letter}
        </span>
      </td>
      <td className="py-2.5 px-4">
        <p className="text-xs text-slate-600 line-clamp-2 min-w-[200px]">{calc.description}</p>
      </td>
    </tr>
  );
});

interface GuruViewProps {
  activeSection: GuruSection;
  periodKey: PeriodKey;
  teacher: TeacherAccount | null;
  selectedMapelKey: string;
  selectedClass: string;
  subjectsMaster: SubjectMaster[];
  classesMaster: ClassMaster[];
  studentsBase: Student[];
  periods: Record<PeriodKey, PeriodData>;
  onSelectMapel: (key: string) => void;
  onSelectClass: (cls: string) => void;
  onUpdateKkm: (subjKey: string, kkm: number) => void;
  onAddTP: () => void;
  onRemoveTP: (tpId: string) => void;
  onUpdateTPText: (tpId: string, title: string) => void;
  onResetDefaultTP: () => void;
  onSaveTPs: (subjKey: string) => void;
  onUpdateTPScore: (studentId: string, tpId: string, val: number) => void;
  onUpdateOtherScore: (studentId: string, subjKey: string, val: number | null) => void;
  onBatchFillEmpty: (className: string, subjKey: string, val: number) => void;
  onSaveGradesStatus: (subjKey: string, status: SubjectStatusType) => void;
  onOpenImportModal: () => void;
  onUpdateNonIntraField: (
    studentId: string,
    group: 'kokurikuler' | 'ekskul' | 'pkl',
    field: string,
    value: string | number | null
  ) => void;
  onSaveNonIntra: () => void;
  onToast: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export function GuruView({
  activeSection,
  periodKey,
  teacher,
  selectedMapelKey,
  selectedClass,
  subjectsMaster,
  classesMaster,
  studentsBase,
  periods,
  onSelectMapel,
  onSelectClass,
  onUpdateKkm,
  onAddTP,
  onRemoveTP,
  onUpdateTPText,
  onResetDefaultTP,
  onSaveTPs,
  onUpdateTPScore,
  onUpdateOtherScore,
  onBatchFillEmpty,
  onSaveGradesStatus,
  onOpenImportModal,
  onUpdateNonIntraField,
  onSaveNonIntra,
  onToast,
}: GuruViewProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [quickFillVal, setQuickFillVal] = useState(85);

  const allowedSubjects = useMemo(() => {
    if (teacher && teacher.allowedMapels.length > 0) {
      return subjectsMaster.filter((m) => teacher.allowedMapels.includes(m.key));
    }
    return subjectsMaster;
  }, [teacher, subjectsMaster]);

  const allowedClasses = useMemo(() => {
    if (teacher && teacher.allowedClasses.length > 0) {
      return classesMaster.filter((c) => teacher.allowedClasses.includes(c.name));
    }
    return classesMaster;
  }, [teacher, classesMaster]);

  const activeSubject =
    allowedSubjects.find((s) => s.key === selectedMapelKey) ||
    allowedSubjects[0] ||
    subjectsMaster[0];

  const activeClass =
    allowedClasses.some((c) => c.name === selectedClass)
      ? selectedClass
      : allowedClasses[0]?.name || classesMaster[0]?.name || 'X-1';

  const classStudents = useMemo(
    () => studentsBase.filter((s) => s.className === activeClass),
    [studentsBase, activeClass]
  );

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return classStudents;
    return classStudents.filter(
      (s) => s.name.toLowerCase().includes(q) || s.nisn.toLowerCase().includes(q)
    );
  }, [classStudents, search]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedStudents = useMemo(
    () => filteredStudents.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredStudents, safePage, pageSize]
  );

  const pData = periods[periodKey];
  const tps = pData.tps;
  const isTPSubject = activeSubject.key === 'pjok';

  const handleDownloadGradeExcelTemplate = async () => {
    try {
      const XLSX = await import('xlsx');
      const rows = classStudents.map((s) => {
        const rec = normalizeStudentRecord(pData.records[s.id], tps, subjectsMaster);
        const base: Record<string, string | number> = {
          NISN: s.nisn,
          Nama_Siswa: s.name,
        };
        if (isTPSubject) {
          tps.forEach((tp, idx) => {
            base[`TP_${idx + 1}`] = rec.pjok[tp.id] ?? 85;
          });
        } else {
          base[`Nilai_${periodKey}`] = rec.other[activeSubject.key] ?? '';
        }
        return base;
      });
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, `Nilai_${activeSubject.shortName}`);
      XLSX.writeFile(wb, `Template_Nilai_${activeSubject.shortName}_${activeClass}_${periodKey}.xlsx`);
      onToast('Template nilai Excel berhasil diunduh.', 'success');
    } catch {
      onToast('Gagal membuat template Excel.', 'warning');
    }
  };

  return (
    <section className="space-y-5">
      {/* Header Konteks Guru */}
      <div className="bg-slate-900 rounded-2xl p-5 text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <p className="text-xs text-slate-300 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="truncate">
              {teacher
                ? `Akun ${teacher.username} · ${allowedSubjects
                    .map((m) => m.shortName)
                    .join(', ')} · Kelas ${allowedClasses.map((c) => c.name).join(', ')}`
                : 'Akses Guru Mapel'}
            </span>
          </p>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight">
            {PERIOD_META[periodKey].fullName} · {activeSubject.shortName} ({activeClass})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
          <div>
            <label htmlFor="select-mapel-guru" className="block text-[10px] font-semibold text-slate-400 mb-1">
              Mapel Diampu
            </label>
            <select
              id="select-mapel-guru"
              value={activeSubject.key}
              onChange={(e) => onSelectMapel(e.target.value)}
              className="bg-white text-slate-900 text-xs font-bold rounded-lg px-2.5 py-1.5 cursor-pointer"
            >
              {allowedSubjects.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.name} ({m.shortName})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="select-kelas-guru" className="block text-[10px] font-semibold text-slate-400 mb-1">
              Kelas Diampu
            </label>
            <select
              id="select-kelas-guru"
              value={activeClass}
              onChange={(e) => {
                onSelectClass(e.target.value);
                setPage(1);
              }}
              className="bg-white text-slate-900 text-xs font-bold rounded-lg px-2.5 py-1.5 cursor-pointer"
            >
              {allowedClasses.map((c) => (
                <option key={c.id} value={c.name}>
                  Kelas {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="input-kkm-guru" className="block text-[10px] font-semibold text-slate-400 mb-1">
              KKM
            </label>
            <input
              id="input-kkm-guru"
              type="number"
              min={50}
              max={95}
              value={activeSubject.kkm}
              onChange={(e) =>
                onUpdateKkm(
                  activeSubject.key,
                  Math.max(50, Math.min(95, parseInt(e.target.value, 10) || 75))
                )
              }
              className="w-16 text-center bg-indigo-50 text-slate-950 font-mono font-bold tabular-nums text-xs rounded-lg py-1.5"
            />
          </div>
        </div>
      </div>

      {/* 2A. TUJUAN PEMBELAJARAN (TP) */}
      {activeSection === 'guru-sec-tp' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Tujuan Pembelajaran (TP) · {periodKey}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {tps.length} TP aktif digunakan untuk menyusun deskripsi capaian kompetensi otomatis
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onResetDefaultTP}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset (5 TP)</span>
              </button>
              <button
                type="button"
                onClick={onAddTP}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah TP</span>
              </button>
              <button
                type="button"
                onClick={() => onSaveTPs(activeSubject.key)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan TP</span>
              </button>
            </div>
          </div>

          <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tps.map((tp, idx) => (
              <div
                key={tp.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-indigo-700">TP {idx + 1}</span>
                  {tps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveTP(tp.id)}
                      aria-label={`Hapus TP ${idx + 1}`}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  defaultValue={tp.title}
                  onBlur={(e) => onUpdateTPText(tp.id, e.target.value)}
                  className="w-full bg-white text-xs text-slate-800 rounded-lg border border-slate-200 p-2.5 resize-none focus:outline-none focus:border-indigo-500"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2B. INPUT NILAI MAPEL */}
      {activeSection === 'guru-sec-nilai' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Daftar Nilai Asesmen {periodKey} · Kelas {activeClass} · KKM {activeSubject.kkm}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {PERIOD_META[periodKey].formulaText} Tekan Enter atau panah atas/bawah untuk pindah baris cepat.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadGradeExcelTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Template Excel</span>
              </button>
              <button
                type="button"
                onClick={onOpenImportModal}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Impor Nilai</span>
              </button>
              <button
                type="button"
                onClick={() => onSaveGradesStatus(activeSubject.key, 'draft')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition whitespace-nowrap"
              >
                <span>Simpan Draft</span>
              </button>
              <button
                type="button"
                onClick={() => onSaveGradesStatus(activeSubject.key, 'final')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition whitespace-nowrap"
              >
                <span>Finalisasi ({periodKey})</span>
              </button>
            </div>
          </div>

          <PaginationBar
            totalItems={filteredStudents.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            searchQuery={search}
            onSearchChange={(q) => {
              setSearch(q);
              setPage(1);
            }}
            extraRight={
              !isTPSubject ? (
                <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2 py-1">
                  <span className="text-[11px] text-slate-500 whitespace-nowrap">Isi kosong:</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={quickFillVal}
                    onChange={(e) => setQuickFillVal(Number(e.target.value) || 0)}
                    className="w-12 text-center text-xs font-mono font-bold border border-slate-200 rounded py-0.5"
                  />
                  <button
                    type="button"
                    onClick={() => onBatchFillEmpty(activeClass, activeSubject.key, quickFillVal)}
                    className="px-2 py-1 rounded bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 whitespace-nowrap"
                  >
                    Terapkan
                  </button>
                </div>
              ) : null
            }
          />

          {pagedStudents.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              Belum ada siswa terdaftar di Kelas {activeClass} atau tidak cocok dengan pencarian.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-3 w-10 text-center">No</th>
                    <th className="py-3 px-3 sm:px-4 min-w-[165px] sticky left-0 bg-slate-50 z-10 border-r border-slate-200">
                      Nama Siswa &amp; NISN
                    </th>
                    {isTPSubject ? (
                      tps.map((tp, idx) => (
                        <th key={tp.id} className="py-3 px-2 text-center w-20 font-mono text-indigo-700">
                          TP {idx + 1}
                        </th>
                      ))
                    ) : (
                      <th className="py-3 px-3 text-center w-28 text-indigo-700">
                        Nilai {periodKey}
                      </th>
                    )}
                    <th className="py-3 px-3 text-center w-24">Nilai Akhir</th>
                    <th className="py-3 px-3 text-center w-24">Predikat</th>
                    <th className="py-3 px-4 min-w-[210px]">Capaian Kompetensi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {pagedStudents.map((student, idx) => (
                    <GuruGradeRow
                      key={student.id}
                      student={student}
                      rowIndex={(safePage - 1) * pageSize + idx + 1}
                      pageRowIdx={idx}
                      subjectKey={activeSubject.key}
                      kkm={activeSubject.kkm}
                      periodKey={periodKey}
                      tps={tps}
                      periods={periods}
                      record={normalizeStudentRecord(pData.records[student.id], tps, subjectsMaster)}
                      onUpdateTPScore={onUpdateTPScore}
                      onUpdateOtherScore={onUpdateOtherScore}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 2C. KOKURIKULER, EKSTRAKURIKULER & PKL */}
      {activeSection === 'guru-sec-nonintra' && (
        <NonIntraTable
          title={`Kokurikuler (TA 2025/2026+), Ekstrakurikuler & PKL · Kelas ${activeClass}`}
          subtitle="Untuk Koordinator Kokurikuler, Pembina Ekstrakurikuler, dan Pembimbing PKL"
          students={classStudents}
          getRecord={(studentId) =>
            normalizeStudentRecord(pData.records[studentId], tps, subjectsMaster)
          }
          onUpdateField={onUpdateNonIntraField}
          onSave={onSaveNonIntra}
        />
      )}
    </section>
  );
}
