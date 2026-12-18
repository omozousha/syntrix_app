import { type FormEvent, useState } from 'react';
import { Preferences } from '@capacitor/preferences';
import { Eye, EyeOff, Lock, Mail, Network } from 'lucide-react';
import { motion } from 'motion/react';
import { useLocale } from '../lib/locale';
import { SESSION_KEYS, getUserRole, triggerHapticFeedback } from '../lib/validator-app';
import { ApiError, api, type SyntrixUser } from '../services/api';
import { AppAlert, AppButton, AppField } from './ui/app-ui';

type LoginPageProps = {
  authError?: string;
  onLogin: (token: string, user: SyntrixUser) => void;
};

export function LoginPage({ authError, onLogin }: LoginPageProps) {
  const { t } = useLocale();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(authError || '');

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    if (isLoading) return;
    triggerHapticFeedback(15);
    setIsLoading(true);
    setErrorMessage('');
    try {
      const login = await api.login({ email, password });
      const session = login.data?.session;
      const token = session?.accessToken || session?.access_token;
      const refreshToken = session?.refreshToken || session?.refresh_token || '';
      const expiresIn = session?.accessTokenExpiresIn || session?.expires_in || 3600;
      if (!token) {
        setErrorMessage(t('login.failedDescription'));
        return;
      }
      const me = await api.getMe(token);
      if (getUserRole(me.data) !== 'user_region') {
        setErrorMessage(t('login.invalidRole'));
        return;
      }
      await Promise.all([
        Preferences.set({ key: SESSION_KEYS.accessToken, value: token }),
        Preferences.set({ key: SESSION_KEYS.refreshToken, value: refreshToken }),
        Preferences.set({
          key: SESSION_KEYS.expiresAt,
          value: String(Date.now() + expiresIn * 1000),
        }),
        Preferences.set({ key: SESSION_KEYS.lastActivityAt, value: String(Date.now()) }),
      ]);
      onLogin(token, me.data);
    } catch (error) {
      console.error('Login failed:', error);
      setErrorMessage(getLoginFailureMessage(error, t));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="app-shell relative z-10 mx-auto flex min-h-[100dvh] flex-col items-center justify-center px-4 sm:px-6 pt-[calc(var(--safe-area-top)+1rem)] pb-[calc(var(--safe-area-bottom)+1rem)]"
    >
      <div className="w-full space-y-8">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', damping: 20 }}
            className="flex size-18 items-center justify-center rounded-[var(--app-radius-card)] border border-primary/30 bg-primary shadow-xl shadow-primary/25"
          >
            <Network className="size-9 text-primary-foreground drop-shadow-xs" />
          </motion.div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">SYNTRIX-ONE</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t('login.accessValidator')}
            </p>
          </div>
        </div>

        <div className="space-y-5 rounded-[var(--app-radius-card)] border border-border/60 bg-card p-4 shadow-liquid sm:p-6">
          <h2 className="text-lg font-bold text-foreground">{t('login.login')}</h2>

          <form onSubmit={handleLogin} className="space-y-4">
            <AppField
              label={t('login.email')}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="validator.region@syntrix.local"
              icon={<Mail className="h-4 w-4" />}
              name="email"
              autoComplete="email"
              inputMode="email"
              spellCheck={false}
              required
            />

            <AppField
              label={t('login.password')}
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              icon={<Lock className="h-4 w-4" />}
              name="password"
              autoComplete="current-password"
              spellCheck={false}
              required
              endAdornment={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="flex size-9 items-center justify-center text-muted-foreground transition-colors hover:text-primary"
                  aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                </button>
              }
            />

            {errorMessage ? (
              <AppAlert>{errorMessage}</AppAlert>
            ) : null}

            <AppButton
              aria-disabled={isLoading}
              aria-busy={isLoading}
              type="submit"
              fullWidth
              className="py-3.5 tracking-wider font-bold aria-disabled:pointer-events-none aria-disabled:opacity-60"
            >
              {isLoading ? t('login.verifying') : t('login.login')}
            </AppButton>
          </form>
        </div>
      </div>
    </motion.main>
  );
}

function getLoginFailureMessage(error: unknown, t: (key: string) => string) {
  if (error instanceof ApiError && error.status === 401) {
    return t('login.invalidCredentials');
  }
  if (error instanceof Error) {
    if (error.message.includes('EMAIL_NOT_VERIFIED')) {
      return t('login.emailUnverifiedDescription');
    }
  }
  return t('login.failedDescription');
}
