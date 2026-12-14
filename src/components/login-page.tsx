import { type FormEvent, useState } from 'react';
import { Preferences } from '@capacitor/preferences';
import { ChevronRight, Eye, EyeOff, Lock, Mail, Network, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { useLocale } from '../lib/locale';
import { SESSION_KEYS, getUserRole, triggerHapticFeedback } from '../lib/validator-app';
import { ApiError, api, type SyntrixUser } from '../services/api';
import { AppAlert, AppButton, AppField } from './ui/app-ui';
import { ActivityDialog, type ActivityDialogTone } from './ui/activity-dialog';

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
  const [dialog, setDialog] = useState<{ open: boolean; tone: ActivityDialogTone; title: string; description?: string }>({
    open: Boolean(authError),
    tone: authError ? 'warning' : 'info',
    title: authError ? t('session.expired') : '',
    description: authError || '',
  });

  const showDialog = (tone: ActivityDialogTone, title: string, description?: string) => {
    setDialog({ open: true, tone, title, description });
  };

  const closeDialog = () => {
    setDialog((prev) => ({ ...prev, open: false }));
  };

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
        const message = login.message || t('login.sessionMissing');
        setErrorMessage(message);
        showDialog('error', t('login.failed'), message);
        return;
      }
      const me = await api.getMe(token);
      if (getUserRole(me.data) !== 'user_region') {
        const message = t('login.invalidRole');
        setErrorMessage(message);
        showDialog('warning', t('login.invalidRole'), message);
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
      const message = getLoginFailureMessage(error, t);
      setErrorMessage(message);
      showDialog(isEmailVerificationError(error) ? 'warning' : 'error', t('login.failed'), message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="app-shell relative z-10 mx-auto flex min-h-[100dvh] flex-col items-center justify-center px-4 sm:px-6 py-[calc(var(--safe-area-top)+1rem)]"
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
              Mobile Validator Workspace
            </p>
          </div>
        </div>

        {/* Login Form Card (Double-Bezel) */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', damping: 24, stiffness: 300, delay: 0.1 }}
          className="rounded-[calc(var(--app-radius-card)+0.5rem)] border border-border/40 bg-muted/10 p-2 shadow-liquid"
        >
          <div className="space-y-5 rounded-[var(--app-radius-card)] border border-border/60 bg-card p-6 shadow-liquid">
            <div className="border-b border-border/40 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" />
                <h2 className="text-sm font-bold text-foreground">Masuk ke Akun Validator</h2>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Gunakan kredensial akun validator region Anda.
              </p>
            </div>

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
                type="submit"
                fullWidth
                className="py-3.5 tracking-wider font-bold aria-disabled:pointer-events-none aria-disabled:opacity-60"
              >
                {isLoading ? (
                  <div className="flex gap-1.5 overflow-hidden" aria-hidden="true">
                    {[0, 0.2, 0.4].map((delay) => (
                      <motion.span
                        key={delay}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 0.8, delay }}
                        className="w-1.5 h-1.5 bg-white rounded-full"
                      />
                    ))}
                  </div>
                ) : null}
                <span>{t('login.login')}</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </AppButton>
            </form>
          </div>
        </motion.div>
      </div>

      <ActivityDialog
        open={dialog.open}
        tone={dialog.tone}
        title={dialog.title}
        description={dialog.description}
        onClose={closeDialog}
      />
    </motion.div>
  );
}

function getLoginFailureMessage(error: unknown, t: (key: string) => string) {
  if (error instanceof ApiError && error.status === 401) {
    return t('login.invalidCredentials');
  }
  if (error instanceof Error) {
    if (error.message.includes('EMAIL_NOT_VERIFIED')) {
      return t('login.emailNotVerified');
    }
    return error.message;
  }
  return t('login.failedDescription');
}

function isEmailVerificationError(error: unknown) {
  return error instanceof Error && error.message.includes('EMAIL_NOT_VERIFIED');
}
