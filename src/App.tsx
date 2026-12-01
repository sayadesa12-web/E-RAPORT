import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookMarked,
  CheckCircle2,
  GitMerge,
  GraduationCap,
  KeyRound,
  LayoutGrid,
  ListPlus,
  LogOut,
  Menu,
  RefreshCw,
  School,
  Sparkles,
  Stamp,
  Table,
  Users,
  X,
} from 'lucide-react';
import { AdminView, type AdminSection } from './components/AdminView';
import { GuruView, type GuruSection } from './components/GuruView';
import { ImportModal } from './components/ImportModal';
import { LoginScreen } from './components/LoginScreen';
import { RaporModal } from './components/RaporModal';
import { ToastContainer } from './components/ToastContainer';
import { WalasView, type WalasSection } from './components/WalasView';
import type {
  PeriodKey,
  PersistedAppData,
  Role,
  SchoolSettings,
  SubjectStatusType,
  SyncMode,
  SyncResult,
  TeacherAccount,
  ToastItem,
} from './types/erapor';
import {
  ADMIN_CREDENTIALS,
  buildDefaultData,
  createDefaultStudentRecord,
  createDefaultTPs,
  normalizeStudentRecord,
  PERIOD_META,
  WALAS_CREDENTIALS,
} from './utils/calculations';
import { loadPersistedState, savePersistedState } from './utils/storage';
import {
  deleteStudentFromSupabase,
  fetchFromSupabase,
  syncCatatanWalasBatchToSupabase,
  syncGradesBatchToSupabase,
  syncNonIntraBatchToSupabase,
  syncSchoolSettingsToSupabase,
  syncTeacherToSupabase,
  syncTPsToSupabase,
  upsertClassToSupabase,
  upsertMapelToSupabase,
  upsertStudentToSupabase,
} from './utils/supabaseSync';

export default function App() {
  const [data, setData] = useState<PersistedAppData>(() => buildDefaultData());
  const [isHydrated, setIsHydrated] = useState(false);

  const [loggedInRole, setLoggedInRole] = useState<Role | null>(null);
  const [loggedInTeacherId, setLoggedInTeacherId] = useState<string | null>(null);
  const [activePeriod, setActivePeriod] = useState<PeriodKey>('PTS');

  const [adminSection, setAdminSection] = useState<AdminSection>('admin-sec-identitas');
  const [guruSection, setGuruSection] = useState<GuruSection>('guru-sec-tp');
  const [walasSection, setWalasSection] = useState<WalasSection>('walas-sec-leger');

  const [selectedGuruMapelKey, setSelectedGuruMapelKey] = useState('pjok');
  const [selectedGuruClass, setSelectedGuruClass] = useState('X-1');
  const [selectedWalasClass, setSelectedWalasClass] = useState('X-1');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [raporStudentId, setRaporStudentId] = useState<string | null>(null);

  const [syncMode, setSyncMode] = useState<SyncMode>('connecting');
  const [syncMessage, setSyncMessage] = useState('Menghubungkan Supabase...');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const saveTimerRef = useRef<number | null>(null);
  const latestDataRef = useRef(data);
  latestDataRef.current = data;

  const showToast = useCallback(
    (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Debounced IndexedDB persistence (zero UI lag when typing fast)
  const schedulePersist = useCallback((nextData: PersistedAppData) => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      void savePersistedState(nextData);
      saveTimerRef.current = null;
    }, 300);
  }, []);

  const updateData = useCallback(
    (updater: (prev: PersistedAppData) => PersistedAppData, immediate = false) => {
      setData((prev) => {
        const next = updater(prev);
        if (immediate) {
          if (saveTimerRef.current !== null) {
            window.clearTimeout(saveTimerRef.current);
            saveTimerRef.current = null;
          }
          void savePersistedState(next);
        } else {
          schedulePersist(next);
        }
        return next;
      });
    },
    [schedulePersist]
  );

  const reportSyncResult = useCallback(
    (res: SyncResult) => {
      if (res.ok) {
        setSyncMode('connected');
        setSyncMessage('Supabase Terhubung');
        showToast(res.message, 'success');
      } else {
        setSyncMode('fallback');
        setSyncMessage('Mode Lokal (Fallback)');
        showToast(res.message, 'warning');
      }
    },
    [showToast]
  );

  const syncSupabaseNow = useCallback(
    async (showFeedback: boolean) => {
      setSyncMode('connecting');
      setSyncMessage('Menyinkronkan...');
      const res = await fetchFromSupabase(latestDataRef.current);
      if (res.connected) {
        setSyncMode('connected');
        setSyncMessage('Supabase Terhubung');
        if (res.patch && Object.keys(res.patch).length > 0) {
          updateData((prev) => ({ ...prev, ...res.patch }), true);
        }
        if (showFeedback) showToast(res.message, 'success');
      } else {
        setSyncMode('fallback');
        setSyncMessage('Mode Lokal (IndexedDB)');
        if (showFeedback) showToast(res.message, 'warning');
      }
    },
    [showToast, updateData]
  );

  // Hydrate from IndexedDB & Supabase on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = await loadPersistedState();
      if (!cancelled && saved) {
        setData((prev) => ({
          schoolSettings: saved.schoolSettings
            ? { ...prev.schoolSettings, ...saved.schoolSettings }
            : prev.schoolSettings,
          teacherAccounts:
            Array.isArray(saved.teacherAccounts) && saved.teacherAccounts.length > 0
              ? saved.teacherAccounts
              : prev.teacherAccounts,
          classesMaster:
            Array.isArray(saved.classesMaster) && saved.classesMaster.length > 0
              ? saved.classesMaster
              : prev.classesMaster,
          studentsBase:
            Array.isArray(saved.studentsBase) && saved.studentsBase.length > 0
              ? saved.studentsBase
              : prev.studentsBase,
          subjectsMaster:
            Array.isArray(saved.subjectsMaster) && saved.subjectsMaster.length > 0
              ? saved.subjectsMaster
              : prev.subjectsMaster,
          periods: saved.periods ?? prev.periods,
        }));
      }
      if (!cancelled) {
        setIsHydrated(true);
        void syncSupabaseNow(false);
      }
    })();

    const handleBeforeUnload = () => {
      if (saveTimerRef.current !== null) {
        void savePersistedState(latestDataRef.current);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      cancelled = true;
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [syncSupabaseNow]);

  const loggedInTeacher = useMemo(
    () => data.teacherAccounts.find((t) => t.id === loggedInTeacherId) ?? null,
    [data.teacherAccounts, loggedInTeacherId]
  );

  // Sinkronkan dropdown kelas & mapel secara otomatis saat data induk atau peran berubah
  useEffect(() => {
    const validClassNames = new Set(data.classesMaster.map((c) => c.name));
    const validSubjectKeys = new Set(data.subjectsMaster.map((m) => m.key));

    if (data.classesMaster.length > 0) {
      if (!validClassNames.has(selectedWalasClass)) {
        setSelectedWalasClass(data.classesMaster[0].name);
      }
      const allowedCls =
        loggedInRole === 'guru' && loggedInTeacher && loggedInTeacher.allowedClasses.length > 0
          ? loggedInTeacher.allowedClasses.filter((cn) => validClassNames.has(cn))
          : data.classesMaster.map((c) => c.name);
      if (allowedCls.length > 0 && !allowedCls.includes(selectedGuruClass)) {
        setSelectedGuruClass(allowedCls[0]);
      }
    }

    if (data.subjectsMaster.length > 0) {
      const allowedMapels =
        loggedInRole === 'guru' && loggedInTeacher && loggedInTeacher.allowedMapels.length > 0
          ? loggedInTeacher.allowedMapels.filter((mk) => validSubjectKeys.has(mk))
          : data.subjectsMaster.map((m) => m.key);
      if (allowedMapels.length > 0 && !allowedMapels.includes(selectedGuruMapelKey)) {
        setSelectedGuruMapelKey(allowedMapels[0]);
      }
    }
  }, [
    data.classesMaster,
    data.subjectsMaster,
    loggedInRole,
    loggedInTeacher,
    selectedGuruClass,
    selectedGuruMapelKey,
    selectedWalasClass,
  ]);

  // Login Handler
  const handleLogin = useCallback(
    (username: string, password: string) => {
      if (
        username === ADMIN_CREDENTIALS.username &&
        password === ADMIN_CREDENTIALS.password
      ) {
        setLoggedInRole('admin');
        setLoggedInTeacherId(null);
        setAdminSection('admin-sec-identitas');
        return;
      }

      if (
        username === WALAS_CREDENTIALS.username &&
        password === WALAS_CREDENTIALS.password
      ) {
        setLoggedInRole('walas');
        setLoggedInTeacherId(null);
        setWalasSection('walas-sec-leger');
        return;
      }

      const matched = data.teacherAccounts.find(
        (t) =>
          t.username.toLowerCase() === username.toLowerCase() && t.password === password
      );

      if (matched) {
        setLoggedInRole('guru');
        setLoggedInTeacherId(matched.id);
        setGuruSection('guru-sec-tp');
        if (matched.allowedMapels.length > 0) {
          setSelectedGuruMapelKey(matched.allowedMapels[0]);
        }
        if (matched.allowedClasses.length > 0) {
          setSelectedGuruClass(matched.allowedClasses[0]);
        }
        return;
      }

      showToast('Username atau kata sandi tidak cocok. Periksa akun di menu Admin.', 'warning');
    },
    [data.teacherAccounts, showToast]
  );

  const handleLogout = () => {
    setLoggedInRole(null);
    setLoggedInTeacherId(null);
    setMobileMenuOpen(false);
  };

  // ==================== ADMIN MUTATIONS ====================
  const handleSaveSettings = (next: SchoolSettings) => {
    updateData((prev) => ({ ...prev, schoolSettings: next }), true);
    void syncSchoolSettingsToSupabase(next).then(reportSyncResult);
  };

  const handleAddTeacher = (acc: Omit<TeacherAccount, 'id'>) => {
    if (
      data.teacherAccounts.some(
        (t) => t.username.toLowerCase() === acc.username.toLowerCase()
      )
    ) {
      showToast('Username sudah dipakai akun guru lain.', 'warning');
      return;
    }
    const created: TeacherAccount = { ...acc, id: `TCH-${Date.now()}` };
    updateData(
      (prev) => ({ ...prev, teacherAccounts: [...prev.teacherAccounts, created] }),
      true
    );
    void syncTeacherToSupabase(created).then(reportSyncResult);
  };

  const handleUpdateTeacher = (updated: TeacherAccount) => {
    if (!updated.username || !updated.password) {
      showToast('Username dan password tidak boleh kosong.', 'warning');
      return;
    }
    updateData(
      (prev) => ({
        ...prev,
        teacherAccounts: prev.teacherAccounts.map((t) =>
          t.id === updated.id ? updated : t
        ),
      }),
      true
    );
    void syncTeacherToSupabase(updated).then(reportSyncResult);
  };

  const handleDeleteTeacher = (id: string) => {
    updateData(
      (prev) => ({
        ...prev,
        teacherAccounts: prev.teacherAccounts.filter((t) => t.id !== id),
      }),
      true
    );
    showToast('Akun guru dihapus.', 'info');
  };

  const handleAddClass = (name: string, walas: string) => {
    const cleanName = name.trim();
    if (data.classesMaster.some((c) => c.name.toLowerCase() === cleanName.toLowerCase())) {
      showToast(`Kelas ${cleanName} sudah ada.`, 'warning');
      return;
    }
    const localId = `CLS-${Date.now()}`;
    updateData(
      (prev) => ({
        ...prev,
        classesMaster: [...prev.classesMaster, { id: localId, name: cleanName, walas }],
      }),
      true
    );
    void upsertClassToSupabase(cleanName, walas).then(({ result, dbId }) => {
      if (result.ok && dbId) {
        updateData(
          (prev) => ({
            ...prev,
            classesMaster: prev.classesMaster.map((c) =>
              c.id === localId ? { ...c, id: dbId } : c
            ),
          }),
          true
        );
      }
      reportSyncResult(result);
    });
  };

  const handleAddStudent = (nisn: string, name: string, className: string) => {
    const cleanNisn = nisn.trim() || '-';
    if (
      cleanNisn !== '-' &&
      data.studentsBase.some((s) => s.nisn.trim() === cleanNisn)
    ) {
      showToast(`Siswa dengan NISN ${cleanNisn} sudah terdaftar.`, 'warning');
      return;
    }
    const newId = `S_${Date.now()}`;
    const newStudent = { id: newId, nisn: cleanNisn, name: name.trim(), className };
    updateData((prev) => {
      const nextPeriods = { ...prev.periods };
      (['PTS', 'PAS', 'PAT'] as PeriodKey[]).forEach((pKey) => {
        const pData = nextPeriods[pKey];
        nextPeriods[pKey] = {
          ...pData,
          records: {
            ...pData.records,
            [newId]: createDefaultStudentRecord(pData.tps, prev.subjectsMaster),
          },
        };
      });
      return {
        ...prev,
        studentsBase: [...prev.studentsBase, newStudent],
        periods: nextPeriods,
      };
    }, true);

    void upsertStudentToSupabase(newStudent, latestDataRef.current.classesMaster).then(
      ({ result, dbId, classDbId }) => {
        if (result.ok && dbId) {
          updateData((prev) => {
            const nextPeriods = { ...prev.periods };
            (['PTS', 'PAS', 'PAT'] as PeriodKey[]).forEach((pKey) => {
              const pData = nextPeriods[pKey];
              if (pData.records[newId]) {
                const nextRecs = { ...pData.records, [dbId]: pData.records[newId] };
                delete nextRecs[newId];
                nextPeriods[pKey] = { ...pData, records: nextRecs };
              }
            });
            return {
              ...prev,
              classesMaster: classDbId
                ? prev.classesMaster.map((c) =>
                    c.name.toLowerCase() === className.toLowerCase() ? { ...c, id: classDbId } : c
                  )
                : prev.classesMaster,
              studentsBase: prev.studentsBase.map((s) =>
                s.id === newId ? { ...s, id: dbId } : s
              ),
              periods: nextPeriods,
            };
          }, true);
        }
        reportSyncResult(result);
      }
    );
  };

  // O(N) bulk import using Map lookup — handles 2,000+ Excel rows instantly without duplicates
  const handleImportStudentsBulk = (
    rows: Array<{ nisn: string; name: string; className: string }>
  ) => {
    let processedCount = 0;
    updateData((prev) => {
      const classByLower = new Map(
        prev.classesMaster.map((c) => [c.name.toLowerCase(), c.name])
      );
      const nextClasses = [...prev.classesMaster];

      const existingByNisn = new Map<string, number>();
      const nextStudents = [...prev.studentsBase];
      nextStudents.forEach((s, i) => {
        if (s.nisn && s.nisn !== '-') existingByNisn.set(s.nisn, i);
      });

      const newStudentIds: string[] = [];
      const baseTs = Date.now();

      rows.forEach((row, idx) => {
        const rawCls = row.className.trim();
        let resolvedClass = classByLower.get(rawCls.toLowerCase());
        if (!resolvedClass && rawCls) {
          resolvedClass = rawCls;
          classByLower.set(rawCls.toLowerCase(), rawCls);
          nextClasses.push({
            id: `CLS-${baseTs}-${idx}`,
            name: rawCls,
            walas: `Wali Kelas ${rawCls}`,
          });
        }
        const finalClass = resolvedClass || nextClasses[0]?.name || 'X-1';

        const existingIdx =
          row.nisn && row.nisn !== '-' ? existingByNisn.get(row.nisn) : undefined;
        if (existingIdx !== undefined) {
          nextStudents[existingIdx] = {
            ...nextStudents[existingIdx],
            name: row.name,
            className: finalClass,
          };
        } else {
          const newId = `S_XLS_${baseTs}_${idx}`;
          if (row.nisn && row.nisn !== '-') {
            existingByNisn.set(row.nisn, nextStudents.length);
          }
          nextStudents.push({
            id: newId,
            nisn: row.nisn || '-',
            name: row.name,
            className: finalClass,
          });
          newStudentIds.push(newId);
        }
        processedCount++;
      });

      const nextPeriods = { ...prev.periods };
      if (newStudentIds.length > 0) {
        (['PTS', 'PAS', 'PAT'] as PeriodKey[]).forEach((pKey) => {
          const pData = nextPeriods[pKey];
          const nextRecords = { ...pData.records };
          for (const sid of newStudentIds) {
            nextRecords[sid] = createDefaultStudentRecord(pData.tps, prev.subjectsMaster);
          }
          nextPeriods[pKey] = { ...pData, records: nextRecords };
        });
      }

      return {
        ...prev,
        classesMaster: nextClasses,
        studentsBase: nextStudents,
        periods: nextPeriods,
      };
    }, true);

    showToast(
      `Berhasil mengimpor ${processedCount.toLocaleString('id-ID')} data siswa tanpa duplikasi.`,
      'success'
    );
  };

  const handleDeleteStudent = (studentId: string) => {
    updateData((prev) => {
      const nextPeriods = { ...prev.periods };
      (['PTS', 'PAS', 'PAT'] as PeriodKey[]).forEach((pKey) => {
        const pData = nextPeriods[pKey];
        const nextRecords = { ...pData.records };
        delete nextRecords[studentId];
        nextPeriods[pKey] = { ...pData, records: nextRecords };
      });
      return {
        ...prev,
        studentsBase: prev.studentsBase.filter((s) => s.id !== studentId),
        periods: nextPeriods,
      };
    }, true);
    void deleteStudentFromSupabase(studentId).then(reportSyncResult);
  };

  const handleAddSubject = (name: string, teacher: string, kkm: number) => {
    const cleanName = name.trim();
    if (data.subjectsMaster.some((m) => m.name.toLowerCase() === cleanName.toLowerCase())) {
      showToast(`Mata pelajaran "${cleanName}" sudah ada.`, 'warning');
      return;
    }
    const key = `subj_${Date.now()}`;
    const shortName = cleanName.length > 10 ? `${cleanName.substring(0, 9)}.` : cleanName;
    const newSubj = { key, shortName, name: cleanName, teacher: teacher.trim(), kkm };
    updateData((prev) => {
      const nextPeriods = { ...prev.periods };
      (['PTS', 'PAS', 'PAT'] as PeriodKey[]).forEach((pKey) => {
        const pData = nextPeriods[pKey];
        const nextRecords = { ...pData.records };
        for (const s of prev.studentsBase) {
          const rec = normalizeStudentRecord(nextRecords[s.id], pData.tps, prev.subjectsMaster);
          nextRecords[s.id] = {
            ...rec,
            other: { ...rec.other, [key]: null },
          };
        }
        nextPeriods[pKey] = {
          ...pData,
          subjectStatus: { ...pData.subjectStatus, [key]: 'empty' },
          records: nextRecords,
        };
      });
      return {
        ...prev,
        subjectsMaster: [...prev.subjectsMaster, newSubj],
        periods: nextPeriods,
      };
    }, true);

    void upsertMapelToSupabase(newSubj).then(({ result, dbId }) => {
      if (result.ok && dbId) {
        updateData(
          (prev) => ({
            ...prev,
            subjectsMaster: prev.subjectsMaster.map((m) =>
              m.key === key ? { ...m, dbId } : m
            ),
          }),
          true
        );
      }
      reportSyncResult(result);
    });
  };

  // ==================== GURU & WALAS MUTATIONS ====================
  const handleUpdateKkm = useCallback(
    (subjKey: string, kkm: number) => {
      updateData((prev) => ({
        ...prev,
        subjectsMaster: prev.subjectsMaster.map((m) =>
          m.key === subjKey ? { ...m, kkm } : m
        ),
      }));
    },
    [updateData]
  );

  const handleAddTP = useCallback(() => {
    updateData((prev) => {
      const pData = prev.periods[activePeriod];
      const nextNum = pData.tps.length + 1;
      const newId = `tp_${Date.now()}`;
      const nextTps = [
        ...pData.tps,
        { id: newId, title: `menerapkan kompetensi lanjutan indikator ke-${nextNum}` },
      ];
      const nextRecords = { ...pData.records };
      for (const s of prev.studentsBase) {
        const rec = normalizeStudentRecord(nextRecords[s.id], pData.tps, prev.subjectsMaster);
        nextRecords[s.id] = {
          ...rec,
          pjok: { ...rec.pjok, [newId]: 85 },
        };
      }
      return {
        ...prev,
        periods: {
          ...prev.periods,
          [activePeriod]: { ...pData, tps: nextTps, records: nextRecords },
        },
      };
    }, true);
  }, [activePeriod, updateData]);

  const handleRemoveTP = useCallback(
    (tpId: string) => {
      updateData((prev) => {
        const pData = prev.periods[activePeriod];
        if (pData.tps.length <= 1) return prev;
        return {
          ...prev,
          periods: {
            ...prev.periods,
            [activePeriod]: {
              ...pData,
              tps: pData.tps.filter((t) => t.id !== tpId),
            },
          },
        };
      }, true);
    },
    [activePeriod, updateData]
  );

  const handleUpdateTPText = useCallback(
    (tpId: string, title: string) => {
      updateData((prev) => {
        const pData = prev.periods[activePeriod];
        return {
          ...prev,
          periods: {
            ...prev.periods,
            [activePeriod]: {
              ...pData,
              tps: pData.tps.map((t) => (t.id === tpId ? { ...t, title } : t)),
            },
          },
        };
      });
    },
    [activePeriod, updateData]
  );

  const handleResetDefaultTP = useCallback(() => {
    updateData((prev) => {
      const pData = prev.periods[activePeriod];
      return {
        ...prev,
        periods: {
          ...prev.periods,
          [activePeriod]: { ...pData, tps: createDefaultTPs() },
        },
      };
    }, true);
    showToast('Tujuan Pembelajaran direset ke 5 TP standar.', 'info');
  }, [activePeriod, showToast, updateData]);

  const handleUpdateTPScore = useCallback(
    (studentId: string, tpId: string, val: number) => {
      updateData((prev) => {
        const pData = prev.periods[activePeriod];
        const rec = normalizeStudentRecord(
          pData.records[studentId],
          pData.tps,
          prev.subjectsMaster
        );
        return {
          ...prev,
          periods: {
            ...prev.periods,
            [activePeriod]: {
              ...pData,
              records: {
                ...pData.records,
                [studentId]: {
                  ...rec,
                  pjok: { ...rec.pjok, [tpId]: val },
                },
              },
            },
          },
        };
      });
    },
    [activePeriod, updateData]
  );

  const handleUpdateOtherScore = useCallback(
    (studentId: string, subjKey: string, val: number | null) => {
      updateData((prev) => {
        const pData = prev.periods[activePeriod];
        const rec = normalizeStudentRecord(
          pData.records[studentId],
          pData.tps,
          prev.subjectsMaster
        );
        return {
          ...prev,
          periods: {
            ...prev.periods,
            [activePeriod]: {
              ...pData,
              records: {
                ...pData.records,
                [studentId]: {
                  ...rec,
                  other: { ...rec.other, [subjKey]: val },
                },
              },
            },
          },
        };
      });
    },
    [activePeriod, updateData]
  );

  const handleBatchFillEmpty = useCallback(
    (className: string, subjKey: string, val: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(val)));
      let count = 0;
      updateData((prev) => {
        const pData = prev.periods[activePeriod];
        const nextRecords = { ...pData.records };
        for (const s of prev.studentsBase) {
          if (s.className !== className) continue;
          const rec = normalizeStudentRecord(nextRecords[s.id], pData.tps, prev.subjectsMaster);
          if (rec.other[subjKey] === null || rec.other[subjKey] === undefined) {
            nextRecords[s.id] = {
              ...rec,
              other: { ...rec.other, [subjKey]: clamped },
            };
            count++;
          }
        }
        return {
          ...prev,
          periods: {
            ...prev.periods,
            [activePeriod]: { ...pData, records: nextRecords },
          },
        };
      }, true);
      showToast(
        count > 0
          ? `${count} nilai kosong di Kelas ${className} diisi ${clamped}.`
          : 'Semua nilai siswa di kelas ini sudah terisi.',
        'success'
      );
    },
    [activePeriod, showToast, updateData]
  );

  const handleApplyImportedGrades = useCallback(
    (updates: Array<{ studentId: string; values: number[] }>) => {
      updateData((prev) => {
        const pData = prev.periods[activePeriod];
        const nextRecords = { ...pData.records };
        for (const item of updates) {
          const rec = normalizeStudentRecord(
            nextRecords[item.studentId],
            pData.tps,
            prev.subjectsMaster
          );
          if (selectedGuruMapelKey === 'pjok') {
            const nextPjok = { ...rec.pjok };
            pData.tps.forEach((tp, idx) => {
              if (item.values[idx] !== undefined) nextPjok[tp.id] = item.values[idx];
            });
            nextRecords[item.studentId] = { ...rec, pjok: nextPjok };
          } else if (item.values[0] !== undefined) {
            nextRecords[item.studentId] = {
              ...rec,
              other: { ...rec.other, [selectedGuruMapelKey]: item.values[0] },
            };
          }
        }
        return {
          ...prev,
          periods: {
            ...prev.periods,
            [activePeriod]: { ...pData, records: nextRecords },
          },
        };
      }, true);
      showToast(`${updates.length} nilai siswa berhasil diterapkan.`, 'success');
    },
    [activePeriod, selectedGuruMapelKey, showToast, updateData]
  );

  const handleSaveTPs = useCallback(
    (subjKey: string) => {
      const subj = latestDataRef.current.subjectsMaster.find((m) => m.key === subjKey);
      if (!subj) return;
      const tps = latestDataRef.current.periods[activePeriod].tps;
      void syncTPsToSupabase(tps, subj, activePeriod).then(reportSyncResult);
    },
    [activePeriod, reportSyncResult]
  );

  const handleSaveGradesStatus = useCallback(
    (subjKey: string, status: SubjectStatusType) => {
      updateData((prev) => {
        const pData = prev.periods[activePeriod];
        return {
          ...prev,
          periods: {
            ...prev.periods,
            [activePeriod]: {
              ...pData,
              subjectStatus: { ...pData.subjectStatus, [subjKey]: status },
            },
          },
        };
      }, true);
      const subj = latestDataRef.current.subjectsMaster.find((m) => m.key === subjKey);
      if (subj) {
        const classStudents = latestDataRef.current.studentsBase.filter(
          (s) => s.className === selectedGuruClass
        );
        void upsertMapelToSupabase(subj).then(({ result }) => {
          if (!result.ok) {
            reportSyncResult(result);
            return;
          }
          void syncGradesBatchToSupabase(
            classStudents,
            subj,
            activePeriod,
            latestDataRef.current,
            status
          ).then(reportSyncResult);
        });
      }
    },
    [activePeriod, reportSyncResult, selectedGuruClass, updateData]
  );

  const handleUpdateNonIntraField = useCallback(
    (
      studentId: string,
      group: 'kokurikuler' | 'ekskul' | 'pkl',
      field: string,
      value: string | number | null
    ) => {
      updateData((prev) => {
        const pData = prev.periods[activePeriod];
        const rec = normalizeStudentRecord(
          pData.records[studentId],
          pData.tps,
          prev.subjectsMaster
        );
        return {
          ...prev,
          periods: {
            ...prev.periods,
            [activePeriod]: {
              ...pData,
              records: {
                ...pData.records,
                [studentId]: {
                  ...rec,
                  [group]: { ...rec[group], [field]: value },
                },
              },
            },
          },
        };
      });
    },
    [activePeriod, updateData]
  );

  const handleSaveNonIntra = useCallback(() => {
    void savePersistedState(latestDataRef.current);
    void syncNonIntraBatchToSupabase(
      latestDataRef.current.studentsBase,
      activePeriod,
      latestDataRef.current
    ).then(reportSyncResult);
  }, [activePeriod, reportSyncResult]);

  const handleSaveCatatanWalas = useCallback(() => {
    void savePersistedState(latestDataRef.current);
    const walasStudents = latestDataRef.current.studentsBase.filter(
      (s) => s.className === selectedWalasClass
    );
    void syncCatatanWalasBatchToSupabase(
      walasStudents,
      activePeriod,
      latestDataRef.current
    ).then(reportSyncResult);
  }, [activePeriod, reportSyncResult, selectedWalasClass]);

  const handleUpdateAttendance = useCallback(
    (studentId: string, type: 's' | 'i' | 'a', val: number) => {
      updateData((prev) => {
        const pData = prev.periods[activePeriod];
        const rec = normalizeStudentRecord(
          pData.records[studentId],
          pData.tps,
          prev.subjectsMaster
        );
        return {
          ...prev,
          periods: {
            ...prev.periods,
            [activePeriod]: {
              ...pData,
              records: {
                ...pData.records,
                [studentId]: {
                  ...rec,
                  att: { ...rec.att, [type]: val },
                },
              },
            },
          },
        };
      });
    },
    [activePeriod, updateData]
  );

  const handleUpdateNote = useCallback(
    (studentId: string, note: string) => {
      updateData((prev) => {
        const pData = prev.periods[activePeriod];
        const rec = normalizeStudentRecord(
          pData.records[studentId],
          pData.tps,
          prev.subjectsMaster
        );
        return {
          ...prev,
          periods: {
            ...prev.periods,
            [activePeriod]: {
              ...pData,
              records: {
                ...pData.records,
                [studentId]: { ...rec, note },
              },
            },
          },
        };
      });
    },
    [activePeriod, updateData]
  );

  const handleUpdatePromotion = useCallback(
    (studentId: string, promotion: string) => {
      updateData((prev) => {
        const pData = prev.periods[activePeriod];
        const rec = normalizeStudentRecord(
          pData.records[studentId],
          pData.tps,
          prev.subjectsMaster
        );
        return {
          ...prev,
          periods: {
            ...prev.periods,
            [activePeriod]: {
              ...pData,
              records: {
                ...pData.records,
                [studentId]: { ...rec, promotion },
              },
            },
          },
        };
      }, true);
      showToast(`Kenaikan kelas diperbarui: ${promotion}.`, 'success');
    },
    [activePeriod, showToast, updateData]
  );

  // Active students list for RaporModal / ImportModal
  const activeGuruClassStudents = useMemo(
    () => data.studentsBase.filter((s) => s.className === selectedGuruClass),
    [data.studentsBase, selectedGuruClass]
  );

  const activeWalasClassStudents = useMemo(
    () => data.studentsBase.filter((s) => s.className === selectedWalasClass),
    [data.studentsBase, selectedWalasClass]
  );

  const activeGuruSubject =
    data.subjectsMaster.find((m) => m.key === selectedGuruMapelKey) || data.subjectsMaster[0];

  if (!isHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-xs font-medium text-slate-500">
        Memuat data E-Rapor...
      </div>
    );
  }

  if (!loggedInRole) {
    return (
      <>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        <LoginScreen
          schoolSettings={data.schoolSettings}
          teacherAccounts={data.teacherAccounts}
          onLogin={handleLogin}
        />
      </>
    );
  }

  const navButtonClass = (active: boolean) =>
    `w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition text-left whitespace-nowrap ${
      active
        ? 'bg-indigo-600 text-white'
        : 'text-slate-700 hover:bg-slate-100'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Top Bar */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="text-sm sm:text-base font-bold text-slate-900 tracking-tight whitespace-nowrap truncate">
              E-Rapor SMK · {data.schoolSettings.schoolName}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void syncSupabaseNow(true)}
              title="Sinkronkan ulang dengan Supabase"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${syncMode === 'connecting' ? 'animate-spin text-indigo-600' : 'text-slate-500'}`}
              />
              <span>{syncMessage}</span>
            </button>

            <div className="hidden md:flex items-center gap-2 text-xs text-slate-600 px-2">
              <span className="font-semibold text-slate-900">
                {loggedInRole === 'admin'
                  ? ADMIN_CREDENTIALS.name
                  : loggedInRole === 'walas'
                  ? WALAS_CREDENTIALS.name
                  : loggedInTeacher?.name || 'Guru Mapel'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {loggedInRole === 'admin'
                  ? 'Admin'
                  : loggedInRole === 'walas'
                  ? `Walas ${selectedWalasClass}`
                  : 'Guru'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Shell */}
      <div className="flex-1 flex max-w-[1440px] w-full mx-auto relative">
        {/* Mobile Backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="no-print fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          />
        )}

        {/* Sidebar Kiri */}
        <aside
          className={`no-print ${
            mobileMenuOpen ? 'fixed inset-y-0 left-0 z-50 flex shadow-2xl' : 'hidden lg:flex'
          } flex-col w-64 shrink-0 bg-white border-r border-slate-200 p-4 space-y-4`}
        >
          <div className="flex items-center justify-between lg:hidden pb-3 border-b border-slate-200">
            <span className="text-xs font-bold text-slate-900">Menu Navigasi</span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Tutup menu"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {loggedInRole === 'admin' && (
            <nav className="space-y-1">
              <p className="px-3 pb-1 text-[11px] font-semibold text-slate-400">Menu Admin</p>
              <button
                type="button"
                onClick={() => {
                  setAdminSection('admin-sec-identitas');
                  setMobileMenuOpen(false);
                }}
                className={navButtonClass(adminSection === 'admin-sec-identitas')}
              >
                <Stamp className="w-4 h-4 shrink-0" />
                <span>Logo, TTD &amp; Tanggal Rapor</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminSection('admin-sec-akun');
                  setMobileMenuOpen(false);
                }}
                className={navButtonClass(adminSection === 'admin-sec-akun')}
              >
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>Akun &amp; Hak Akses Guru</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminSection('admin-sec-kelas');
                  setMobileMenuOpen(false);
                }}
                className={navButtonClass(adminSection === 'admin-sec-kelas')}
              >
                <School className="w-4 h-4 shrink-0" />
                <span>Data Kelas &amp; Wali Kelas</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminSection('admin-sec-siswa');
                  setMobileMenuOpen(false);
                }}
                className={navButtonClass(adminSection === 'admin-sec-siswa')}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>Siswa &amp; Upload Excel</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminSection('admin-sec-mapel');
                  setMobileMenuOpen(false);
                }}
                className={navButtonClass(adminSection === 'admin-sec-mapel')}
              >
                <BookMarked className="w-4 h-4 shrink-0" />
                <span>Daftar Mata Pelajaran</span>
              </button>
            </nav>
          )}

          {loggedInRole === 'guru' && (
            <nav className="space-y-1">
              <p className="px-3 pb-1 text-[11px] font-semibold text-slate-400">Menu Guru Mapel</p>
              <button
                type="button"
                onClick={() => {
                  setGuruSection('guru-sec-tp');
                  setMobileMenuOpen(false);
                }}
                className={navButtonClass(guruSection === 'guru-sec-tp')}
              >
                <ListPlus className="w-4 h-4 shrink-0" />
                <span>Tujuan Pembelajaran (TP)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setGuruSection('guru-sec-nilai');
                  setMobileMenuOpen(false);
                }}
                className={navButtonClass(guruSection === 'guru-sec-nilai')}
              >
                <Table className="w-4 h-4 shrink-0" />
                <span>Input Nilai Mapel</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setGuruSection('guru-sec-nonintra');
                  setMobileMenuOpen(false);
                }}
                className={navButtonClass(guruSection === 'guru-sec-nonintra')}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Kokurikuler, Ekskul &amp; PKL</span>
              </button>
            </nav>
          )}

          {loggedInRole === 'walas' && (
            <nav className="space-y-1">
              <p className="px-3 pb-1 text-[11px] font-semibold text-slate-400">Menu Wali Kelas</p>
              <button
                type="button"
                onClick={() => {
                  setWalasSection('walas-sec-leger');
                  setMobileMenuOpen(false);
                }}
                className={navButtonClass(walasSection === 'walas-sec-leger')}
              >
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <span>Leger, Absensi &amp; Kenaikan</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setWalasSection('walas-sec-nonintra');
                  setMobileMenuOpen(false);
                }}
                className={navButtonClass(walasSection === 'walas-sec-nonintra')}
              >
                <Award className="w-4 h-4 shrink-0" />
                <span>Kokurikuler, Ekskul &amp; PKL</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setWalasSection('walas-sec-status');
                  setMobileMenuOpen(false);
                }}
                className={navButtonClass(walasSection === 'walas-sec-status')}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Status Finalisasi Mapel</span>
              </button>
            </nav>
          )}

          <div className="mt-auto pt-4 border-t border-slate-200 px-2 text-[11px] text-slate-500 leading-relaxed">
            <p className="font-semibold text-slate-700">Penyimpanan Teroptimasi</p>
            <p className="mt-0.5">
              Menggunakan IndexedDB dan paginasi cepat agar lancar hingga ribuan siswa.
            </p>
          </div>
        </aside>

        {/* Area Konten Utama */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 py-5 space-y-5">
          {(loggedInRole === 'guru' || loggedInRole === 'walas') && (
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <GitMerge className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xs sm:text-sm font-bold text-slate-900">
                    Periode Penilaian Terkoneksi (PTS → PAS → PAT)
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {PERIOD_META[activePeriod].hint}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl w-full xl:w-auto">
                {(['PTS', 'PAS', 'PAT'] as PeriodKey[]).map((key) => {
                  const active = activePeriod === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setActivePeriod(key);
                        showToast(`Periode aktif: ${PERIOD_META[key].fullName}.`, 'info');
                      }}
                      className={`px-3 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {key === 'PAT' ? 'PAT (Genap)' : key}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {loggedInRole === 'admin' && (
            <AdminView
              activeSection={adminSection}
              schoolSettings={data.schoolSettings}
              teacherAccounts={data.teacherAccounts}
              classesMaster={data.classesMaster}
              studentsBase={data.studentsBase}
              subjectsMaster={data.subjectsMaster}
              onSaveSettings={handleSaveSettings}
              onAddTeacher={handleAddTeacher}
              onUpdateTeacher={handleUpdateTeacher}
              onDeleteTeacher={handleDeleteTeacher}
              onAddClass={handleAddClass}
              onAddStudent={handleAddStudent}
              onImportStudentsBulk={handleImportStudentsBulk}
              onDeleteStudent={handleDeleteStudent}
              onAddSubject={handleAddSubject}
              onToast={showToast}
            />
          )}

          {loggedInRole === 'guru' && (
            <GuruView
              activeSection={guruSection}
              periodKey={activePeriod}
              teacher={loggedInTeacher}
              selectedMapelKey={selectedGuruMapelKey}
              selectedClass={selectedGuruClass}
              subjectsMaster={data.subjectsMaster}
              classesMaster={data.classesMaster}
              studentsBase={data.studentsBase}
              periods={data.periods}
              onSelectMapel={setSelectedGuruMapelKey}
              onSelectClass={setSelectedGuruClass}
              onUpdateKkm={handleUpdateKkm}
              onAddTP={handleAddTP}
              onRemoveTP={handleRemoveTP}
              onUpdateTPText={handleUpdateTPText}
              onResetDefaultTP={handleResetDefaultTP}
              onSaveTPs={handleSaveTPs}
              onUpdateTPScore={handleUpdateTPScore}
              onUpdateOtherScore={handleUpdateOtherScore}
              onBatchFillEmpty={handleBatchFillEmpty}
              onSaveGradesStatus={handleSaveGradesStatus}
              onOpenImportModal={() => setImportModalOpen(true)}
              onUpdateNonIntraField={handleUpdateNonIntraField}
              onSaveNonIntra={handleSaveNonIntra}
              onToast={showToast}
            />
          )}

          {loggedInRole === 'walas' && (
            <WalasView
              activeSection={walasSection}
              periodKey={activePeriod}
              selectedClass={selectedWalasClass}
              classesMaster={data.classesMaster}
              studentsBase={data.studentsBase}
              subjectsMaster={data.subjectsMaster}
              periods={data.periods}
              onSelectClass={setSelectedWalasClass}
              onUpdateAttendance={handleUpdateAttendance}
              onUpdateNote={handleUpdateNote}
              onUpdatePromotion={handleUpdatePromotion}
              onUpdateNonIntraField={handleUpdateNonIntraField}
              onSaveNonIntra={handleSaveNonIntra}
              onSaveCatatanWalas={handleSaveCatatanWalas}
              onOpenRapor={setRaporStudentId}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Modal Impor Nilai */}
      <ImportModal
        isOpen={importModalOpen}
        periodKey={activePeriod}
        subjectShortName={activeGuruSubject.shortName}
        isTPSubject={activeGuruSubject.key === 'pjok'}
        tps={data.periods[activePeriod].tps}
        classStudents={activeGuruClassStudents}
        onClose={() => setImportModalOpen(false)}
        onApplyGrades={handleApplyImportedGrades}
        onToast={showToast}
      />

      {/* Modal Cetak Rapor */}
      <RaporModal
        studentId={raporStudentId}
        classStudents={activeWalasClassStudents}
        periodKey={activePeriod}
        schoolSettings={data.schoolSettings}
        subjectsMaster={data.subjectsMaster}
        classesMaster={data.classesMaster}
        periods={data.periods}
        defaultWalasName={WALAS_CREDENTIALS.name}
        onSelectStudent={setRaporStudentId}
        onClose={() => setRaporStudentId(null)}
      />
    </div>
  );
}
