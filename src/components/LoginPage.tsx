import { useState, type FormEvent } from 'react';
import { ApiError, login } from '../api/students';
import type { AuthUser } from '../types/student';

interface LoginPageProps {
  onLoginSuccess: (token: string, user: AuthUser) => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [email, setEmail] = useState('admin@kampus.ac.id');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await login(email.trim(), password);
      onLoginSuccess(res.access_token, res.user);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.messages.join(', '));
      } else {
        setError(
          'Tidak dapat terhubung ke server backend. Pastikan student-api berjalan di http://localhost:3000.',
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-shell">
      <section className="login-card" aria-labelledby="login-heading">
        <div className="login-header">
          <h1 id="login-heading">StudentHub</h1>
          <p>Masuk untuk mengelola daftar mahasiswa</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {error && (
            <div className="form-alert" role="alert">
              {error}
            </div>
          )}

          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              className="input"
              placeholder="email@kampus.ac.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              className="input"
              placeholder="Masukkan password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 4 }}
            disabled={loading}
          >
            {loading ? 'Memproses...' : 'Masuk ke Sistem'}
          </button>

          <div className="login-hint">
            Akun default: <span className="mono">admin@kampus.ac.id</span> /{' '}
            <span className="mono">admin123</span>
          </div>
        </form>
      </section>
    </main>
  );
}
