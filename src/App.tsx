import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ApiError,
  clearAuthSession,
  createStudent,
  deleteStudent,
  getStoredToken,
  getStoredUser,
  getStudents,
  saveAuthSession,
  updateStudent,
} from './api/students';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { LoginPage } from './components/LoginPage';
import { StudentDetailModal } from './components/StudentDetailModal';
import { StudentModal } from './components/StudentModal';
import type { AuthUser, CreateStudentPayload, Student } from './types/student';

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

export function App() {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [majorFilter, setMajorFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [openWithAi, setOpenWithAi] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);

  // Toast
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((type: ToastState['type'], message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleLoginSuccess = (newToken: string, loggedInUser: AuthUser) => {
    saveAuthSession(newToken, loggedInUser);
    setToken(newToken);
    setUser(loggedInUser);
    setLoading(true);
    showToast('success', `Selamat datang, ${loggedInUser.name}`);
  };

  const handleLogout = useCallback(() => {
    clearAuthSession();
    setToken(null);
    setUser(null);
    setStudents([]);
    setError(null);
  }, []);

  useEffect(() => {
    if (!token) return;

    let cancelled = false;

    getStudents({
      major: majorFilter || undefined,
      semester: semesterFilter ? Number(semesterFilter) : undefined,
    })
      .then((data) => {
        if (cancelled) return;
        setStudents(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError) {
          if (err.statusCode === 401) {
            handleLogout();
            showToast('error', 'Sesi login berakhir. Silakan login kembali.');
            return;
          }
          setError(err.messages.join(', '));
        } else {
          setError(
            'Tidak dapat terhubung ke server backend (student-api). Pastikan backend berjalan di http://localhost:3000.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, majorFilter, semesterFilter, reloadTick, handleLogout, showToast]);

  const triggerReload = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.nim.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.major.toLowerCase().includes(q),
    );
  }, [students, searchQuery]);

  const stats = useMemo(() => {
    const total = students.length;
    const avgGpa =
      total > 0
        ? (students.reduce((acc, s) => acc + s.gpa, 0) / total).toFixed(2)
        : '0.00';
    const uniqueMajors = new Set(students.map((s) => s.major.trim())).size;

    return { total, avgGpa, uniqueMajors };
  }, [students]);

  const handleOpenCreate = () => {
    setEditingStudent(null);
    setOpenWithAi(false);
    setIsFormOpen(true);
  };

  const handleOpenAiCreate = () => {
    setEditingStudent(null);
    setOpenWithAi(true);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (student: Student) => {
    setEditingStudent(student);
    setOpenWithAi(false);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (payload: CreateStudentPayload) => {
    if (editingStudent) {
      await updateStudent(editingStudent.id, payload);
      showToast('success', `Data ${payload.name} berhasil diperbarui`);
    } else {
      await createStudent(payload);
      showToast('success', `Mahasiswa ${payload.name} berhasil ditambahkan`);
    }
    triggerReload();
  };

  const handleDeleteConfirm = async (id: number) => {
    try {
      const removed = await deleteStudent(id);
      showToast('success', `Mahasiswa ${removed.name} berhasil dihapus`);
      triggerReload();
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.messages.join(', ')
          : 'Gagal menghapus mahasiswa';
      showToast('error', msg);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setMajorFilter('');
    setSemesterFilter('');
  };

  const hasActiveFilter = Boolean(searchQuery || majorFilter || semesterFilter);

  if (!token) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-wordmark">
            <span className="brand-title">StudentHub</span>
            <span className="brand-sub">Sistem Pencatatan Data Mahasiswa</span>
          </div>

          <div className="topbar-meta">
            {user && <span className="user-label">{user.email}</span>}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleLogout}
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="page-head">
          <div>
            <h1>Daftar Mahasiswa</h1>
            <p className="page-head-sub">
              Kelola biodata mahasiswa, filter jurusan atau semester, dan
              ekstrak draf dari teks.
            </p>
          </div>

          <div className="page-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={triggerReload}
              disabled={loading}
            >
              {loading ? 'Memuat...' : 'Muat Ulang'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleOpenAiCreate}
            >
              Ekstrak dari Teks (AI)
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleOpenCreate}
            >
              Tambah Mahasiswa
            </button>
          </div>
        </div>

        <section className="ledger-summary" aria-label="Ringkasan data aktif">
          <div className="ledger-metric">
            <span className="ledger-metric-label">Total Mahasiswa:</span>
            <span className="ledger-metric-value mono">{stats.total}</span>
          </div>
          <div className="ledger-metric">
            <span className="ledger-metric-label">Rata-rata IPK:</span>
            <span className="ledger-metric-value mono">{stats.avgGpa}</span>
          </div>
          <div className="ledger-metric">
            <span className="ledger-metric-label">Jurusan Tercatat:</span>
            <span className="ledger-metric-value mono">
              {stats.uniqueMajors}
            </span>
          </div>
        </section>

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={triggerReload}
            >
              Coba Lagi
            </button>
          </div>
        )}

        <section className="registry-panel" aria-label="Tabel data mahasiswa">
          <div className="filter-bar">
            <div>
              <label htmlFor="search-student" className="sr-only">
                Cari nama, NIM, atau email
              </label>
              <input
                id="search-student"
                type="text"
                className="input"
                placeholder="Cari nama, NIM, atau email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="filter-major" className="sr-only">
                Filter jurusan
              </label>
              <input
                id="filter-major"
                type="text"
                className="input"
                placeholder="Filter jurusan..."
                value={majorFilter}
                onChange={(e) => setMajorFilter(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="filter-semester" className="sr-only">
                Filter semester
              </label>
              <select
                id="filter-semester"
                className="select select-filter"
                value={semesterFilter}
                onChange={(e) => setSemesterFilter(e.target.value)}
              >
                <option value="">Semua Semester</option>
                {Array.from({ length: 14 }, (_, i) => i + 1).map((sem) => (
                  <option key={sem} value={String(sem)}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleResetFilters}
              >
                Reset Filter
              </button>
            )}
          </div>

          {loading ? (
            <div className="state-box">
              <h2>Memuat daftar mahasiswa...</h2>
              <p>Sedang mengambil data terbaru dari server student-api.</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="state-box">
              <h2>
                {hasActiveFilter
                  ? 'Tidak ada mahasiswa yang cocok dengan filter'
                  : 'Belum ada data mahasiswa'}
              </h2>
              <p>
                {hasActiveFilter
                  ? 'Ubah kata kunci pencarian atau reset filter untuk melihat seluruh daftar.'
                  : 'Klik "Tambah Mahasiswa" untuk mencatat data mahasiswa pertama.'}
              </p>
              {hasActiveFilter ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleResetFilters}
                >
                  Reset Filter
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleOpenCreate}
                >
                  Tambah Mahasiswa
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>NIM</th>
                      <th>Mahasiswa</th>
                      <th>Jurusan</th>
                      <th>Semester</th>
                      <th>IPK</th>
                      <th style={{ textAlign: 'right' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((student) => (
                      <tr key={student.id}>
                        <td className="mono">{student.nim}</td>
                        <td>
                          <div className="student-name">{student.name}</div>
                          <div className="student-email">{student.email}</div>
                        </td>
                        <td>{student.major}</td>
                        <td className="mono">Sem {student.semester}</td>
                        <td className="mono">{student.gpa.toFixed(2)}</td>
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="row-btn"
                              onClick={() => setViewingStudent(student)}
                            >
                              Detail
                            </button>
                            <button
                              type="button"
                              className="row-btn"
                              onClick={() => handleOpenEdit(student)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="row-btn danger"
                              onClick={() => setDeletingStudent(student)}
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="table-footer">
                <span>
                  Menampilkan <strong>{filteredStudents.length}</strong> dari{' '}
                  <strong>{students.length}</strong> mahasiswa
                </span>
                <span>Draft without direction (ENERGY 1 / RHYTHM 1 / MOTION 1)</span>
              </div>
            </>
          )}
        </section>
      </main>

      <footer className="app-footer">
        <span>StudentHub</span>
        <span>Backend API: student-api</span>
      </footer>

      {isFormOpen && (
        <StudentModal
          key={`${editingStudent?.id ?? 'new'}-${openWithAi ? 'ai' : 'manual'}`}
          editingStudent={editingStudent}
          defaultAiOpen={openWithAi}
          onClose={() => setIsFormOpen(false)}
          onSubmit={handleFormSubmit}
        />
      )}

      <DeleteConfirmModal
        student={deletingStudent}
        onClose={() => setDeletingStudent(null)}
        onConfirm={handleDeleteConfirm}
      />

      <StudentDetailModal
        student={viewingStudent}
        onClose={() => setViewingStudent(null)}
      />

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;
