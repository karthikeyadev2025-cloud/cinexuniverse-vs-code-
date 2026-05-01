import { useEffect, useState, useRef } from 'react';
import { User, Bell, Shield, Save, Camera } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';

const GOLD = '#D4AF37';
const CYAN = '#1AD8D6';
const VOID = '#03050F';
const SNOW = '#E8EAFF';

type TabType = 'profile' | 'notifications' | 'security';

interface ProfileForm { display_name: string; bio: string; city: string }
interface NotifForm { email_updates: boolean; call_sheet_alerts: boolean; task_reminders: boolean; payment_receipts: boolean }
interface SecurityForm { current_password: string; new_password: string; confirm_password: string }

export default function SettingsPage() {
  const { user, profile, loadProfile } = useAuthStore();
  const addToast = useUIStore(s => s.addToast);
  const [activeTab, setActiveTab] = useState<TabType>('profile');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 5 * 1024 * 1024) {
      addToast({ title: 'File too large', description: 'Max 5MB', variant: 'error' });
      return;
    }
    setUploadingAvatar(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path);
      const { error: dbErr } = await supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', user.id);
      if (dbErr) throw dbErr;
      // Update local store
      const { useAuthStore } = await import('../../store/authStore');
      useAuthStore.getState().setProfile({ ...useAuthStore.getState().profile!, avatar_url: publicUrl });
      addToast({ title: 'Avatar updated!', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Upload failed', description: err instanceof Error ? err.message : 'Unknown error', variant: 'error' });
    }
    setUploadingAvatar(false);
  };
  
  const [profileForm, setProfileForm] = useState<ProfileForm>({ display_name: '', bio: '', city: '' });
  const [notifForm, setNotifForm] = useState<NotifForm>({ email_updates: true, call_sheet_alerts: true, task_reminders: false, payment_receipts: true });
  const [secForm, setSecForm] = useState<SecurityForm>({ current_password: '', new_password: '', confirm_password: '' });
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoadingProfile(true);
      const { data } = await supabase
        .from('profiles')
        .select('display_name, bio, city, notification_prefs')
        .eq('id', user.id)
        .maybeSingle();
      if (data) {
        setProfileForm({
          display_name: data.display_name ?? '',
          bio: data.bio ?? '',
          city: data.city ?? '',
        });
        if (data.notification_prefs) {
          setNotifForm(prev => ({ ...prev, ...data.notification_prefs }));
        }
      }
      setLoadingProfile(false);
    })();
  }, [user]);

  const handleSaveProfile = async () => {
    if (!user) return;
    setSavingProfile(true);
    const { error } = await supabase.from('profiles').update({
      display_name: profileForm.display_name,
      bio: profileForm.bio,
      city: profileForm.city,
    }).eq('id', user.id);
    setSavingProfile(false);
    if (!error) {
      loadProfile(user.id);
      addToast({ title: 'Profile updated', variant: 'success' });
    } else {
      addToast({ title: 'Failed to save profile', description: error.message, variant: 'error' });
    }
  };

  const handleSaveNotifs = async () => {
    if (!user) return;
    const { error } = await supabase.from('profiles').update({ notification_prefs: notifForm }).eq('id', user.id);
    if (!error) {
      addToast({ title: 'Notification preferences saved', variant: 'success' });
    } else {
      addToast({ title: 'Failed to save preferences', description: error.message, variant: 'error' });
    }
  };

  const handleChangePassword = async () => {
    if (!secForm.new_password || secForm.new_password !== secForm.confirm_password) {
      addToast({ title: 'Passwords do not match', variant: 'warning' });
      return;
    }
    if (secForm.new_password.length < 8) {
      addToast({ title: 'Password must be at least 8 characters', variant: 'warning' });
      return;
    }
    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: secForm.new_password });
    setSavingPassword(false);
    if (!error) {
      addToast({ title: 'Password changed successfully', variant: 'success' });
      setSecForm({ current_password: '', new_password: '', confirm_password: '' });
    } else {
      addToast({ title: 'Failed to change password', description: error.message, variant: 'error' });
    }
  };

  const inputStyle = { width: '100%', background: '#1A1A2E', border: '1px solid #2A2A3E', borderRadius: '8px', padding: '0.6rem 0.8rem', color: SNOW, outline: 'none', fontSize: '0.875rem', boxSizing: 'border-box' as const };
  const labelStyle = { fontSize: '0.78rem', color: '#8892B0', display: 'block' as const, marginBottom: '0.35rem' };
  const fieldStyle = { display: 'flex', flexDirection: 'column' as const, gap: '0.1rem' };

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'profile', label: 'Profile', icon: <User size={16} /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell size={16} /> },
    { id: 'security', label: 'Security', icon: <Shield size={16} /> },
  ];

  return (
    <div style={{ background: VOID, minHeight: '100vh', color: SNOW, padding: '2rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: GOLD }}>Settings</h1>
        <p style={{ color: '#8892B0', fontSize: '0.85rem', marginTop: '0.25rem' }}>Manage your account and preferences.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '2rem', maxWidth: '800px' }}>
        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: activeTab === tab.id ? GOLD + '22' : 'transparent',
                border: activeTab === tab.id ? `1px solid ${GOLD}44` : '1px solid transparent',
                borderRadius: '8px',
                padding: '0.6rem 0.85rem',
                color: activeTab === tab.id ? GOLD : '#8892B0',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.85rem',
                fontWeight: activeTab === tab.id ? 600 : 400,
                textAlign: 'left',
              }}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ background: '#0A0A12', borderRadius: '16px', border: '1px solid #1A1A2E', padding: '1.75rem' }}>
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <h2 style={{ color: SNOW, fontWeight: 600, fontSize: '1rem', margin: 0 }}>Profile Information</h2>

              {loadingProfile ? (
                <div style={{ color: '#8892B0', fontSize: '0.85rem' }}>Loading…</div>
              ) : (
                <>
                  {/* Avatar */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: profile?.avatar_url ? `url(${profile.avatar_url}) center/cover` : GOLD + '33', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 700, color: GOLD, flexShrink: 0 }}>
                      {!profile?.avatar_url && (profileForm.display_name ? profileForm.display_name[0].toUpperCase() : user?.email?.[0]?.toUpperCase() ?? '?')}
                    </div>
                    <div>
                      <div style={{ color: SNOW, fontWeight: 600 }}>{profileForm.display_name || 'Your Name'}</div>
                      <div style={{ color: '#8892B0', fontSize: '0.8rem' }}>{user?.email}</div>
                      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarUpload} style={{ display: 'none' }} />
                      <button
                        disabled={uploadingAvatar}
                        style={{ background: 'none', border: 'none', color: GOLD, cursor: uploadingAvatar ? 'wait' : 'pointer', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.3rem', padding: 0 }}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Camera size={13} /> {uploadingAvatar ? 'Uploading…' : 'Change avatar'}
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={fieldStyle}>
                      <label style={labelStyle}>Display Name</label>
                      <input value={profileForm.display_name} onChange={e => setProfileForm(f => ({ ...f, display_name: e.target.value }))} placeholder="Your name" style={inputStyle} />
                    </div>
                    <div style={fieldStyle}>
                      <label style={labelStyle}>Bio</label>
                      <textarea value={profileForm.bio} onChange={e => setProfileForm(f => ({ ...f, bio: e.target.value }))} rows={3} placeholder="Tell the crew about yourself…"
                        style={{ ...inputStyle, resize: 'vertical' }} />
                    </div>
                    <div style={fieldStyle}>
                      <label style={labelStyle}>City</label>
                      <input value={profileForm.city} onChange={e => setProfileForm(f => ({ ...f, city: e.target.value }))} placeholder="e.g. Hyderabad" style={inputStyle} />
                    </div>
                    <div style={fieldStyle}>
                      <label style={labelStyle}>Email</label>
                      <input value={user?.email ?? ''} disabled style={{ ...inputStyle, color: '#8892B0', cursor: 'not-allowed' }} />
                    </div>
                  </div>

                  <button
                    onClick={handleSaveProfile}
                    disabled={savingProfile}
                    style={{ background: savingProfile ? '#6B5B1A' : GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.65rem 1.5rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem', alignSelf: 'flex-start' }}
                  >
                    <Save size={15} /> {savingProfile ? 'Saving…' : 'Save Profile'}
                  </button>
                </>
              )}
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <h2 style={{ color: SNOW, fontWeight: 600, fontSize: '1rem', margin: 0 }}>Notification Preferences</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {([
                  { key: 'email_updates' as const, label: 'Product Updates', desc: 'News about CINEX features and improvements' },
                  { key: 'call_sheet_alerts' as const, label: 'Call Sheet Alerts', desc: 'Notify when a call sheet is sent or updated' },
                  { key: 'task_reminders' as const, label: 'Task Reminders', desc: 'Daily digest of upcoming due tasks' },
                  { key: 'payment_receipts' as const, label: 'Payment Receipts', desc: 'Email receipt for all transactions' },
                ] as const).map(item => (
                  <label key={item.key} style={{ display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer', padding: '0.75rem', background: '#0D0D18', borderRadius: '10px', border: '1px solid #1A1A2E' }}>
                    <input
                      type='checkbox'
                      checked={notifForm[item.key]}
                      onChange={e => setNotifForm(f => ({ ...f, [item.key]: e.target.checked }))}
                      style={{ width: '16px', height: '16px', accentColor: GOLD, cursor: 'pointer', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ color: SNOW, fontSize: '0.875rem', fontWeight: 500 }}>{item.label}</div>
                      <div style={{ color: '#8892B0', fontSize: '0.75rem', marginTop: '0.1rem' }}>{item.desc}</div>
                    </div>
                    <div style={{ width: '36px', height: '20px', borderRadius: '10px', background: notifForm[item.key] ? GOLD + '44' : '#2A2A3E', border: `2px solid ${notifForm[item.key] ? GOLD : '#3A3A4E'}`, display: 'flex', alignItems: 'center', padding: '2px', transition: 'all 0.2s', cursor: 'pointer' }}>
                      <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: notifForm[item.key] ? GOLD : '#6B7280', transform: notifForm[item.key] ? 'translateX(16px)' : 'translateX(0)', transition: 'all 0.2s' }} />
                    </div>
                  </label>
                ))}
              </div>
              <button
                onClick={handleSaveNotifs}
                style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.65rem 1.5rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem', alignSelf: 'flex-start' }}
              >
                <Save size={15} /> Save Preferences
              </button>
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <h2 style={{ color: SNOW, fontWeight: 600, fontSize: '1rem', margin: 0 }}>Change Password</h2>
              <div style={{ background: '#0D0D18', border: '1px solid #1A1A2E', borderRadius: '10px', padding: '0.75rem 1rem', color: '#8892B0', fontSize: '0.8rem' }}>
                For security, you need to be recently logged in to change your password. If prompted, please sign in again.
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={fieldStyle}>
                  <label style={labelStyle}>New Password</label>
                  <input
                    type='password'
                    value={secForm.new_password}
                    onChange={e => setSecForm(f => ({ ...f, new_password: e.target.value }))}
                    placeholder="Minimum 8 characters"
                    style={inputStyle}
                  />
                </div>
                <div style={fieldStyle}>
                  <label style={labelStyle}>Confirm New Password</label>
                  <input
                    type='password'
                    value={secForm.confirm_password}
                    onChange={e => setSecForm(f => ({ ...f, confirm_password: e.target.value }))}
                    placeholder="Repeat new password"
                    style={{ ...inputStyle, borderColor: secForm.confirm_password && secForm.new_password !== secForm.confirm_password ? '#FF6448' : '#2A2A3E' }}
                  />
                  {secForm.confirm_password && secForm.new_password !== secForm.confirm_password && (
                    <span style={{ color: '#FF6448', fontSize: '0.72rem', marginTop: '0.25rem' }}>Passwords do not match</span>
                  )}
                </div>
              </div>
              <button
                onClick={handleChangePassword}
                disabled={savingPassword || !secForm.new_password || secForm.new_password !== secForm.confirm_password}
                style={{
                  background: savingPassword || !secForm.new_password || secForm.new_password !== secForm.confirm_password ? '#6B5B1A' : CYAN,
                  color: VOID,
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.65rem 1.5rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.9rem',
                  alignSelf: 'flex-start',
                }}
              >
                <Shield size={15} /> {savingPassword ? 'Updating…' : 'Update Password'}
              </button>

              {/* Account Info */}
              <div style={{ borderTop: '1px solid #1A1A2E', paddingTop: '1.5rem' }}>
                <h3 style={{ color: SNOW, fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.75rem' }}>Account Details</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[
                    { label: 'Email', value: user?.email ?? '—' },
                    { label: 'Account ID', value: user?.id ? user.id.slice(0, 16) + '…' : '—' },
                    { label: 'Last Sign In', value: user?.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString('en-IN') : '—' },
                    { label: 'Plan', value: (profile as any)?.plan ?? 'Spotlight (Free)' },
                  ].map(row => (
                    <div key={row.label} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                      <span style={{ color: '#8892B0', fontSize: '0.78rem', minWidth: '100px' }}>{row.label}</span>
                      <span style={{ color: SNOW, fontSize: '0.82rem', fontFamily: row.label === 'Account ID' ? 'monospace' : 'inherit' }}>{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
