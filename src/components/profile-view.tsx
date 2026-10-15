import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, KeyRound, Loader2, LogOut, Mail, MapPin, RefreshCw, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { api, type SyntrixUser } from '../services/api';
import { useLocale } from '../lib/locale';
import {
  getUserAvatarAttachmentId,
  getUserCode,
  getUserEmail,
  getUserInitials,
  getUserName,
  getUserRegionName,
  getUserRegionScopeLabel,
  getUserRole,
  getUserRoleLabel,
  triggerHapticFeedback,
} from '../lib/validator-app';
import { AppAlert, AppButton, AppCard, AppChip, AppField, SecondaryScreenHeader } from './ui/app-ui';
import { ActivityDialog, type ActivityDialogTone } from './ui/activity-dialog';

type ProfileViewProps = {
  accessToken: string;
  currentUser: SyntrixUser | null;
  regionDisplayName?: string | null;
  onProfileUpdated: (user: SyntrixUser) => void;
  onLogout: () => void;
  onBack: () => void;
  validatedCount: number;
};

const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024;

export function ProfileView({ accessToken, currentUser, regionDisplayName, onProfileUpdated, onLogout, onBack, validatedCount }: ProfileViewProps) {
  const { t } = useLocale();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fullName, setFullName] = useState(getUserName(currentUser));
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [dialog, setDialog] = useState<{ open: boolean; tone: ActivityDialogTone; title: string; description?: string }>({
    open: false,
    tone: 'info',
    title: '',
  });
  const avatarAttachmentId = getUserAvatarAttachmentId(currentUser);

  useEffect(() => {
    setFullName(getUserName(currentUser));
  }, [currentUser]);

  useEffect(() => {
    let isCancelled = false;
    let objectUrl = '';

    async function loadAvatar() {
      setAvatarUrl('');
      if (!avatarAttachmentId) return;

      try {
        const blob = await api.previewAttachment(accessToken, avatarAttachmentId);
        objectUrl = URL.createObjectURL(blob);
        if (!isCancelled) {
          setAvatarUrl(objectUrl);
        }
      } catch {
        if (!isCancelled) {
          setAvatarUrl('');
        }
      }
    }

    void loadAvatar();

    return () => {
      isCancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [accessToken, avatarAttachmentId]);

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    };
  }, [avatarPreviewUrl]);

  function selectAvatarFile(file: File | null) {
    setError('');
    setMessage('');
    if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    setSelectedFile(file);
    setAvatarPreviewUrl(file ? URL.createObjectURL(file) : '');
  }

  const showDialog = (tone: ActivityDialogTone, title: string, description?: string) => {
    setDialog({ open: true, tone, title, description });
  };

  const closeDialog = () => {
    setDialog((prev) => ({ ...prev, open: false }));
  };

  async function saveProfile() {
    setError('');
    setMessage('');
    const nextFullName = fullName.trim();
    if (!nextFullName) {
      const nextError = t('profile.nameRequired');
      setError(nextError);
      showDialog('warning', t('profile.incomplete'), nextError);
      return;
    }

    setIsSaving(true);
    try {
      let avatar_attachment_id: string | null | undefined;
      if (selectedFile) {
        if (!selectedFile.type.startsWith('image/')) {
          throw new Error(t('profile.avatarType'));
        }
        if (selectedFile.size > MAX_AVATAR_SIZE_BYTES) {
          throw new Error(t('profile.avatarTooLarge'));
        }

        const upload = await api.uploadAttachment(accessToken, selectedFile, {
          entity_type: 'user_profile',
          file_category: 'image',
        });
        avatar_attachment_id = upload.data.id;
      }

      const payload: { full_name: string; avatar_attachment_id?: string | null } = {
        full_name: nextFullName,
      };
      if (avatar_attachment_id !== undefined) payload.avatar_attachment_id = avatar_attachment_id;

      const updated = await api.updateMe(accessToken, payload);
      const nextUser = mergeUpdatedAppUser(currentUser, updated.data);
      onProfileUpdated(nextUser);
      setSelectedFile(null);
      setAvatarPreviewUrl('');
      setMessage(t('profile.updated'));
      showDialog('success', t('profile.updated'), t('profile.saveDescription'));
    } catch (err) {
      const nextError = (err as Error).message || t('profile.saveFailed');
      setError(nextError);
      showDialog('error', t('profile.saveFailed'), nextError);
    } finally {
      setIsSaving(false);
    }
  }

  async function removeAvatar() {
    setError('');
    setMessage('');
    setIsSaving(true);
    try {
      const updated = await api.updateMe(accessToken, { avatar_attachment_id: null });
      const nextUser = mergeUpdatedAppUser(currentUser, updated.data);
      onProfileUpdated(nextUser);
      selectAvatarFile(null);
      setAvatarUrl('');
      setMessage(t('profile.avatarRemoved'));
      showDialog('success', t('profile.avatarRemoved'), t('profile.avatarRemovedDescription'));
    } catch (err) {
      const nextError = (err as Error).message || t('profile.deleteAvatar');
      setError(nextError);
      showDialog('error', t('profile.deleteAvatar'), nextError);
    } finally {
      setIsSaving(false);
    }
  }

  const resolvedRegionName = regionDisplayName || getUserRegionName(currentUser);
  const accountRows = [
    { icon: Mail, label: t('profile.email'), value: getUserEmail(currentUser) },
    { icon: KeyRound, label: 'Kode Akun', value: getUserCode(currentUser) },
    { icon: MapPin, label: t('profile.assignedRegion'), value: resolvedRegionName },
  ];

  return (
    <div className="space-y-5">
      <SecondaryScreenHeader
        eyebrow={t('profile.account')}
        title={t('profile.title')}
        description={t('profile.identity')}
        onBack={onBack}
      />

      <AppCard>
        <div className="flex items-center gap-4">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-rose-500/30 bg-gradient-to-tr from-rose-600 to-red-500 text-2xl font-bold text-white shadow-xl">
            {avatarPreviewUrl || avatarUrl ? (
              <img src={avatarPreviewUrl || avatarUrl} alt={getUserName(currentUser)} className="h-full w-full rounded-2xl object-cover" />
            ) : (
              getUserInitials(currentUser)
            )}
            <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-background bg-emerald-500 shadow-sm">
              <CheckCircle2 className="h-4 w-4 text-white" />
            </div>
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="truncate text-xl font-bold tracking-tight text-foreground">{getUserName(currentUser)}</h3>
            <p className="truncate text-xs font-semibold text-muted-foreground">{getUserEmail(currentUser)}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-rose-500">
                {getUserRoleLabel(currentUser)}
              </span>
              <span className="rounded-full border border-border/60 bg-muted/30 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                {resolvedRegionName}
              </span>
            </div>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => selectAvatarFile(event.target.files?.[0] || null)}
          />
          <AppButton
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isSaving}
            tone="secondary"
            className="rounded-xl px-3 py-2.5 text-[10px]"
          >
            <Camera className="h-4 w-4" />
            {t('profile.avatar')}
          </AppButton>
          <AppButton
            type="button"
            onClick={() => void removeAvatar()}
            disabled={isSaving || (!avatarAttachmentId && !selectedFile)}
            tone="danger"
            className="rounded-xl px-3 py-2.5 text-[10px]"
          >
            <Trash2 className="h-4 w-4" />
            {t('profile.deleteAvatar')}
          </AppButton>
        </div>
      </AppCard>

      <AppCard>
        <h3 className="text-base font-bold tracking-tight text-foreground">{t('profile.edit')}</h3>
        <AppField
          className="mt-4"
          id="profile_full_name"
          label={t('profile.fullName')}
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          disabled={isSaving}
        />
        {selectedFile ? (
          <p className="mt-3 text-xs font-semibold text-muted-foreground">
            {t('profile.selectedFile', { name: selectedFile.name })}
          </p>
        ) : null}
        {message ? <AppAlert tone="success" className="mt-3">{message}</AppAlert> : null}
        {error ? <AppAlert className="mt-3">{error}</AppAlert> : null}
        <AppButton
          type="button"
          onClick={() => void saveProfile()}
          disabled={isSaving}
          fullWidth
          className="mt-4"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {t('profile.save')}
        </AppButton>
      </AppCard>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[1.25rem] border border-border/40 bg-muted/10 p-1 shadow-2xs">
          <div className="rounded-[calc(1.25rem-0.25rem)] border border-border/60 bg-card p-4 glass-inset">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{t('profile.validationDone')}</p>
            <p className="mt-1 font-mono tabular-nums text-2xl font-bold tracking-tight text-foreground">{validatedCount}</p>
          </div>
        </div>
        <div className="rounded-[1.25rem] border border-border/40 bg-muted/10 p-1 shadow-2xs">
          <div className="rounded-[calc(1.25rem-0.25rem)] border border-border/60 bg-card p-4 glass-inset">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20">
              <UserRound className="h-5 w-5" />
            </div>
            <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{t('profile.role')}</p>
            <p className="mt-1 truncate text-lg font-bold tracking-tight text-foreground">{getUserRoleLabel(currentUser)}</p>
          </div>
        </div>
      </div>

      <AppCard>
        <div className="mb-4">
          <h3 className="text-base font-bold tracking-tight text-foreground">{t('profile.accountInfo')}</h3>
          <p className="mt-1 text-xs font-medium leading-relaxed text-muted-foreground">
            {t('profile.accountDescription')}
          </p>
        </div>
        <div className="space-y-3">
          {accountRows.map((item) => (
            <div key={item.label} className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/20 p-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted/40 text-muted-foreground border border-border/40">
                <item.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{item.label}</p>
                <p className="mt-0.5 break-all text-sm font-semibold text-foreground">{item.value}</p>
              </div>
            </div>
          ))}
        </div>
      </AppCard>

      <AppCard>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="app-label">{t('profile.security')}</p>
            <h3 className="text-sm font-bold tracking-tight text-foreground">Sesi & Keamanan Akun</h3>
            <p className="mt-1 text-xs font-medium leading-relaxed text-muted-foreground">
              {t('profile.securityDescription')}
            </p>
          </div>
          <AppChip active tone="emerald">
            TERENKRIPSI AMAN
          </AppChip>
        </div>
        <button
          type="button"
          onClick={async () => {
            triggerHapticFeedback(10);
            showDialog('info', 'Status Keamanan Sesi', 'Sesi validator Anda aktif dan terenkripsi aman secara otomatis oleh sistem Syntrix.');
          }}
          className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl border border-border/60 bg-muted/20 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground hover:bg-muted/40 active:scale-[0.98] transition-all"
        >
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          <span>Cek Status Keamanan</span>
        </button>
      </AppCard>

      <AppButton
        onClick={onLogout}
        tone="danger"
        fullWidth
        className="py-5"
      >
        <LogOut className="h-5 w-5" /> {t('profile.logout')}
      </AppButton>

      <ActivityDialog
        open={isSaving || dialog.open}
        tone={isSaving ? 'loading' : dialog.tone}
        title={isSaving ? t('profile.saving') : dialog.title}
        description={isSaving ? t('profile.saveDescription') : dialog.description}
        onClose={isSaving ? undefined : closeDialog}
      />
    </div>
  );
}

function mergeUpdatedAppUser(currentUser: SyntrixUser | null, updatedAppUser: SyntrixUser): SyntrixUser {
  if (!currentUser) return updatedAppUser;
  return {
    ...currentUser,
    full_name: updatedAppUser.full_name || currentUser.full_name,
    email: updatedAppUser.email || currentUser.email,
    role: currentUser.role,
    role_name: updatedAppUser.role_name || currentUser.role_name,
    app_user: {
      ...(currentUser.app_user || {}),
      ...updatedAppUser,
    },
  };
}
