import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Mail, Lock, User as UserIcon, Eye, EyeOff, ArrowRight, Sparkles, RefreshCw } from 'lucide-react';
import { User } from 'firebase/auth';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  signOut,
} from '../firebase';
import { DottedSwirlCorner, PUBLIKA_LOGO_PATH, WroughtIronBorder } from './WhimsyDecorations';

interface OnboardingScreenProps {
  pendingVerificationUser: User | null;
  onVerificationChecked: () => Promise<void>;
}

export function OnboardingScreen({
  pendingVerificationUser,
  onVerificationChecked,
}: OnboardingScreenProps) {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showConsoleGuide, setShowConsoleGuide] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setShowConsoleGuide(false);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        setErrorMsg('Login Google dibatalkan. Silakan coba lagi.');
      } else {
        setErrorMsg('Gagal masuk dengan Google. Pastikan pop-up diizinkan oleh browser.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setShowConsoleGuide(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Mohon lengkapi email dan password terlebih dahulu.');
      return;
    }
    if (mode === 'register' && !name.trim()) {
      setErrorMsg('Mohon isi nama lengkap kamu.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password minimal 6 karakter.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await updateProfile(cred.user, { displayName: name.trim() });
        if (!cred.user.emailVerified) {
          await sendEmailVerification(cred.user);
          setInfoMsg('Akun dibuat! Tautan verifikasi telah dikirim ke email kamu.');
        }
      } else {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setShowConsoleGuide(true);
        setErrorMsg(
          'Login Email/Password belum diaktifkan di Firebase Console project ini. Kamu bisa mengaktifkannya atau langsung gunakan Masuk dengan Google di bawah.'
        );
      } else if (code === 'auth/email-already-in-use') {
        setErrorMsg('Email sudah terdaftar. Silakan pindah ke tab Masuk.');
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setErrorMsg('Email atau password tidak sesuai.');
      } else if (code === 'auth/invalid-email') {
        setErrorMsg('Format email tidak valid.');
      } else {
        setErrorMsg('Gagal memproses akun. Coba lagi atau gunakan Masuk dengan Google.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerificationUser) return;
    setLoading(true);
    setErrorMsg('');
    try {
      await sendEmailVerification(pendingVerificationUser);
      setInfoMsg('Email verifikasi baru telah dikirim ke kotak masuk kamu.');
    } catch {
      setErrorMsg('Tunggu sebentar sebelum mengirim ulang email verifikasi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#FCFFE0] relative flex flex-col justify-between overflow-x-hidden">
      {/* Top Header Strip with consistent top-left logo */}
      <header className="relative z-10 bg-[#B5175E] rounded-b-2xl px-4 sm:px-8 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <img
            src={PUBLIKA_LOGO_PATH}
            alt="Logo Publika"
            className="w-10 h-10 rounded-full object-cover border-2 border-[#FCFFE0] shadow-sm"
          />
          <span className="font-hellprint-shadow text-xl sm:text-2xl text-[#FCFFE0] tracking-wider">
            PUBLIKA
          </span>
        </div>
        <span className="font-bwp text-sm sm:text-base text-[#D1E86F]">
          Content Scheduler
        </span>
      </header>

      <DottedSwirlCorner color="#34C2C1" className="w-32 sm:w-40 absolute top-14 left-0 opacity-75" />
      <DottedSwirlCorner color="#34C2C1" flip className="w-32 sm:w-40 absolute top-14 right-0 opacity-75" />

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md bg-white/95 backdrop-blur-sm rounded-3xl p-6 sm:p-8 shadow-xl border-2 border-[#34C2C1]/40"
        >
          {pendingVerificationUser ? (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#ECFAAC] flex items-center justify-center text-3xl shadow-sm">
                ✉️
              </div>
              <h2 className="font-hellprint text-2xl text-[#B5175E]">Verifikasi Email</h2>
              <p className="font-silverstone text-sm text-[#4A2538]">
                Kami telah mengirim tautan verifikasi ke{' '}
                <strong className="text-[#B5175E]">{pendingVerificationUser.email}</strong>. Klik
                tautan tersebut lalu tekan tombol di bawah untuk masuk ke Publika.
              </p>
              {infoMsg && (
                <p className="font-silverstone text-xs bg-[#ECFAAC] text-[#3F6212] p-3 rounded-2xl">
                  {infoMsg}
                </p>
              )}
              {errorMsg && (
                <p className="font-silverstone text-xs bg-[#FCE7F3] text-[#B5175E] p-3 rounded-2xl">
                  {errorMsg}
                </p>
              )}
              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={onVerificationChecked}
                  className="w-full font-bwp text-lg py-3 rounded-full bg-[#34C2C1] text-[#FCFFE0] shadow-md hover:brightness-95 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  Saya Sudah Verifikasi
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleResendVerification}
                  className="w-full font-bwp text-base py-2.5 rounded-full bg-[#D1E86F] text-[#3F6212] hover:brightness-95 transition-all cursor-pointer"
                >
                  Kirim Ulang Email
                </button>
                <button
                  type="button"
                  onClick={() => signOut(auth)}
                  className="font-silverstone text-xs text-[#7A3155] underline pt-1 cursor-pointer"
                >
                  Gunakan akun lain
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="text-center mb-6">
                <span className="inline-flex items-center gap-1.5 text-xs font-silverstone font-bold text-[#34C2C1] mb-1">
                  <Sparkles className="w-3.5 h-3.5" /> Ruang Kerja Konten Pribadi & Tim
                </span>
                <h1 className="font-hellprint text-3xl text-[#B5175E]">
                  {mode === 'register' ? 'Buat Akun Baru' : 'Selamat Datang Kembali'}
                </h1>
                <p className="font-silverstone text-sm text-[#6E495B] mt-1">
                  {mode === 'register'
                    ? 'Isi data dirimu untuk mulai menjadwalkan konten'
                    : 'Masuk untuk mengakses kalender dan tim kerjamu'}
                </p>
              </div>

              {/* Segmented Toggle: Daftar / Masuk */}
              <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-[#FCFFE0] rounded-full border border-[#D1E86F] mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg('');
                    setShowConsoleGuide(false);
                  }}
                  className={`font-bwp text-base py-2 rounded-full transition-all cursor-pointer ${
                    mode === 'register'
                      ? 'bg-[#B5175E] text-[#FCFFE0] shadow-sm'
                      : 'text-[#6E495B] hover:text-[#B5175E]'
                  }`}
                >
                  Daftar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg('');
                    setShowConsoleGuide(false);
                  }}
                  className={`font-bwp text-base py-2 rounded-full transition-all cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[#B5175E] text-[#FCFFE0] shadow-sm'
                      : 'text-[#6E495B] hover:text-[#B5175E]'
                  }`}
                >
                  Masuk
                </button>
              </div>

              <form onSubmit={handleEmailAuth} className="space-y-3.5">
                {mode === 'register' && (
                  <div>
                    <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1 ml-1">
                      Nama Lengkap
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-[#34C2C1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Contoh: Sepia Hartanti"
                        className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#FCFFE0]/70 border-2 border-[#D1E86F] focus:border-[#34C2C1] focus:outline-none font-silverstone text-sm text-[#2B192E]"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1 ml-1">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#34C2C1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#FCFFE0]/70 border-2 border-[#D1E86F] focus:border-[#34C2C1] focus:outline-none font-silverstone text-sm text-[#2B192E]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1 ml-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#34C2C1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-[#FCFFE0]/70 border-2 border-[#D1E86F] focus:border-[#34C2C1] focus:outline-none font-silverstone text-sm text-[#2B192E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E495B] hover:text-[#B5175E] cursor-pointer"
                      aria-label="Tampilkan password"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <div className="rounded-2xl bg-[#FCE7F3] border border-[#E84C98]/40 p-3 text-xs font-silverstone text-[#B5175E]">
                    <p className="font-semibold">{errorMsg}</p>
                    {showConsoleGuide && (
                      <ol className="list-decimal ml-4 mt-1.5 space-y-0.5 text-[11px] text-[#7A3155]">
                        <li>Buka Firebase Console &gt; Authentication &gt; Sign-in method.</li>
                        <li>Pilih Add new provider &gt; Email/Password lalu aktifkan.</li>
                        <li>Atau langsung klik tombol Masuk dengan Google di bawah.</li>
                      </ol>
                    )}
                  </div>
                )}

                {infoMsg && (
                  <div className="rounded-2xl bg-[#ECFAAC] p-3 text-xs font-silverstone text-[#3F6212]">
                    {infoMsg}
                  </div>
                )}

                <motion.button
                  type="submit"
                  disabled={loading}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="w-full font-bwp text-lg py-3 rounded-full bg-[#B5175E] text-[#FCFFE0] shadow-md shadow-[#B5175E]/25 hover:bg-[#9E1251] disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading
                    ? 'Memproses...'
                    : mode === 'register'
                    ? 'Daftar & Mulai'
                    : 'Masuk ke Publika'}
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </form>

              <div className="relative my-5 flex items-center justify-center">
                <div className="border-t border-[#D1E86F] w-full" />
                <span className="px-3 bg-white font-silverstone text-xs text-[#6E495B] shrink-0">
                  atau lebih cepat
                </span>
                <div className="border-t border-[#D1E86F] w-full" />
              </div>

              <motion.button
                type="button"
                disabled={loading}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleGoogleSignIn}
                className="w-full py-3 px-4 rounded-full bg-[#34C2C1] text-[#FCFFE0] font-bwp text-lg shadow-md shadow-[#34C2C1]/25 hover:brightness-95 disabled:opacity-60 transition-all flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <svg className="w-5 h-5 bg-white rounded-full p-0.5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.9C6.2 7.2 8.9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.7c-.2-.8-.4-1.7-.4-2.7s.1-1.9.4-2.7L1.6 6.4C.6 8.2 0 10.1 0 12s.6 3.8 1.6 5.6l3.7-2.9z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.2 0 6-1.1 8-2.9l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.9C3.5 20.4 7.4 23 12 23z"
                  />
                </svg>
                Masuk dengan Google
              </motion.button>
            </>
          )}
        </motion.div>
      </main>

      <div className="relative z-0 opacity-30">
        <WroughtIronBorder color="#B5175E" />
      </div>
    </div>
  );
}
