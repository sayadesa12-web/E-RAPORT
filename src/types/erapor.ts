export type Role = 'admin' | 'guru' | 'walas';
export type PeriodKey = 'PTS' | 'PAS' | 'PAT';
export type SubjectStatusType = 'final' | 'draft' | 'empty';
export type SyncMode = 'connecting' | 'connected' | 'fallback';

export interface TPItem {
  id: string;
  title: string;
}

export interface Student {
  id: string;
  nisn: string;
  name: string;
  className: string;
}

export interface ClassMaster {
  id: string;
  name: string;
  walas: string;
}

export interface SubjectMaster {
  key: string;
  dbId?: string;
  shortName: string;
  name: string;
  teacher: string;
  kkm: number;
}

export interface SyncResult {
  ok: boolean;
  mode: SyncMode;
  message: string;
}

export interface TeacherAccount {
  id: string;
  name: string;
  username: string;
  password: string;
  allowedMapels: string[];
  allowedClasses: string[];
}

export interface SchoolSettings {
  schoolName: string;
  schoolAddress: string;
  logoUrl: string;
  principalName: string;
  principalNip: string;
  ttdPrincipalUrl: string;
  datePTS: string;
  datePAS: string;
  datePAT: string;
}

export interface KokurikulerData {
  tema: string;
  predikat: string;
  catatan: string;
}

export interface EkskulData {
  nama: string;
  predikat: string;
  keterangan: string;
}

export interface PklData {
  dudi: string;
  nilai: number | null;
  keterangan: string;
}

export interface AttendanceData {
  s: number;
  i: number;
  a: number;
}

export interface StudentPeriodRecord {
  pjok: Record<string, number>;
  other: Record<string, number | null>;
  att: AttendanceData;
  note: string;
  promotion: string;
  kokurikuler: KokurikulerData;
  ekskul: EkskulData;
  pkl: PklData;
}

export interface PeriodData {
  subjectStatus: Record<string, SubjectStatusType>;
  tps: TPItem[];
  records: Record<string, StudentPeriodRecord>;
}

export interface PersistedAppData {
  schoolSettings: SchoolSettings;
  teacherAccounts: TeacherAccount[];
  classesMaster: ClassMaster[];
  studentsBase: Student[];
  subjectsMaster: SubjectMaster[];
  periods: Record<PeriodKey, PeriodData>;
}

export interface PredicateInfo {
  letter: string;
  status: string;
  isPassed: boolean;
  badgeClass: string;
}

export interface SubjectCalculation {
  ptsScore: number | null;
  pasScore: number | null;
  finalScore: number | null;
  description: string;
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning';
}
