import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Lock,
  Search,
  ShieldCheck,
  Upload,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { OFFICIAL_DIRECTOR } from '../../config/officialContact';
import { getEnrolledMfaCount } from '../../lib/firebase';
import { formatTimestamp } from '../../lib/format';
import { StaffRole } from '../../types';

const STAFF_ROLES: StaffRole[] = [
  'Super Admin',
  'Property Manager',
  'Sales Executive',
  'Accountant',
  'Content Manager',
];

export const AdminStaffTab: React.FC = () => {
  const {
    staffMembers,
    staffInvites,
    createStaffInvite,
    revokeStaffInvite,
    updateStaffMemberRole,
    toggleStaffActive,
    showToast,
  } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('Sales Executive');
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setSending(true);
    try {
      await createStaffInvite({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        designation: designation.trim() || staffRole,
        staffRole,
      });
      setName('');
      setEmail('');
      setPhone('');
      setDesignation('');
    } finally {
      setSending(false);
    }
  };

  const copyInviteLink = async (inviteId: string) => {
    const url = `${window.location.origin}/admin/login?invite=${encodeURIComponent(inviteId)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(inviteId);
      showToast('Staff invitation link copied to clipboard.');
      window.setTimeout(() => setCopiedId(null), 2500);
    } catch {
      showToast(`Invite Link: ${url}`);
    }
  };

  return (
    <div className="space-y-8">
      {/* Super Admin Identity & Invite Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#E9E7E2] p-6 space-y-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#A6864C] font-semibold">
              Primary Super Admin
            </p>
            <h2 className="font-serif text-2xl mt-1">{OFFICIAL_DIRECTOR.name}</h2>
            <p className="text-xs text-[#525252]">
              {OFFICIAL_DIRECTOR.designation} · {OFFICIAL_DIRECTOR.company} · {OFFICIAL_DIRECTOR.phoneDisplay}
            </p>
          </div>

          <form onSubmit={handleInvite} className="space-y-3 pt-3 border-t border-[#E9E7E2] text-sm">
            <h3 className="font-serif text-lg flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#A6864C]" /> Invite Staff Member
            </h3>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Staff Full Name *</label>
              <input required type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya Verma" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Work Email *</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="priya@aureliaestates.in" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#525252] mb-1">Phone</label>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 ..." className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
              </div>
              <div>
                <label className="block text-xs text-[#525252] mb-1">RBAC Role *</label>
                <select value={staffRole} onChange={(e) => setStaffRole(e.target.value as StaffRole)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]">
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Designation</label>
              <input type="text" value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Senior Advisory Associate" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
            <button
              type="submit"
              disabled={sending}
              className="w-full py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em]"
            >
              {sending ? 'Creating Invite...' : 'Generate Invitation Link'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E9E7E2]">
          <div className="p-5 border-b border-[#E9E7E2]">
            <h3 className="font-serif text-2xl">Active Staff Members ({staffMembers.length})</h3>
            <p className="text-xs text-[#5C5C5C] mt-0.5">
              5-Role RBAC permissions are enforced both in UI routes and Firestore Security Rules.
            </p>
          </div>
          <div className="divide-y divide-[#E9E7E2]">
            {staffMembers.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#5C5C5C]">
                No invited staff members activated yet. Use the form on the left to generate an invitation link.
              </div>
            ) : (
              staffMembers.map((member) => (
                <div key={member.uid} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#171717]">
                      {member.name} ·{' '}
                      <span className={member.active ? 'text-emerald-700' : 'text-red-700'}>
                        {member.active ? 'Active' : 'Suspended'}
                      </span>
                    </p>
                    <p className="text-xs text-[#5C5C5C]">
                      {member.email} · {member.designation} {member.phone ? `· ${member.phone}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Staff role for ${member.name}`}
                      value={member.staffRole}
                      onChange={(e) =>
                        void updateStaffMemberRole(member.uid, e.target.value as StaffRole)
                      }
                      className="px-2.5 py-1.5 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                    >
                      {STAFF_ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => void toggleStaffActive(member.uid, !member.active)}
                      className={`px-3 py-1.5 border text-xs font-medium ${
                        member.active
                          ? 'border-red-300 text-red-700 hover:bg-red-50'
                          : 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                      }`}
                    >
                      {member.active ? 'Disable' : 'Activate'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Staff Invitations Log */}
      <div className="bg-white border border-[#E9E7E2]">
        <div className="p-5 border-b border-[#E9E7E2]">
          <h3 className="font-serif text-xl">Staff Onboarding Invitations ({staffInvites.length})</h3>
        </div>
        <div className="divide-y divide-[#E9E7E2]">
          {staffInvites.length === 0 ? (
            <p className="p-8 text-xs text-[#5C5C5C]">No staff invitations issued yet.</p>
          ) : (
            staffInvites.map((inv) => (
              <div key={inv.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold text-[#171717]">
                    {inv.name} ({inv.email}) — <span className="text-[#A6864C]">{inv.staffRole}</span>
                  </p>
                  <p className="font-mono text-[11px] text-[#737373]">
                    Invite ID: {inv.id} · Status: {inv.status} · Expires: {inv.expiresAt?.slice(0, 10)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {inv.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => void copyInviteLink(inv.id)}
                        className="px-3 py-1.5 border border-[#171717] inline-flex items-center gap-1 font-medium"
                      >
                        {copiedId === inv.id ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedId === inv.id ? 'Copied' : 'Copy Invite Link'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void revokeStaffInvite(inv.id)}
                        className="px-3 py-1.5 border border-red-300 text-red-700 hover:bg-red-50"
                      >
                        Revoke
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const AdminSecurityTab: React.FC = () => {
  const {
    firebaseUser,
    auditLogs,
    exportFullDatabaseBackup,
    restoreDatabaseBackup,
    showToast,
  } = useApp();

  const [logSearch, setLogSearch] = useState('');
  const [restoring, setRestoring] = useState(false);

  const mfaCount = getEnrolledMfaCount(firebaseUser);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter((l) =>
      [l.action, l.summary, l.actorName, l.actorEmail, l.actorRole, l.targetType]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [auditLogs, logSearch]);

  const handleDownloadBackup = () => {
    const payload = exportFullDatabaseBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aurelia_estates_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Full database JSON backup downloaded.');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      await restoreDatabaseBackup(parsed);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Backup restore failed.');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Security Controls & Backup/Restore */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#E9E7E2] p-6 space-y-4">
          <h2 className="font-serif text-2xl inline-flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#A6864C]" /> Security Controls Status
          </h2>
          <div className="space-y-2.5 text-xs text-[#404040]">
            <p className="flex items-center justify-between py-2 border-b border-[#E9E7E2]">
              <span>Firebase Authentication + Email Verification</span>
              <span className="font-mono text-emerald-700 font-semibold">ENFORCED</span>
            </p>
            <p className="flex items-center justify-between py-2 border-b border-[#E9E7E2]">
              <span>Inactivity Session Timeout</span>
              <span className="font-mono text-emerald-700 font-semibold">30 MINUTES AUTO-LOGOUT</span>
            </p>
            <p className="flex items-center justify-between py-2 border-b border-[#E9E7E2]">
              <span>Login Brute-Force Lockout</span>
              <span className="font-mono text-emerald-700 font-semibold">5 ATTEMPTS · 15 MIN LOCK</span>
            </p>
            <p className="flex items-center justify-between py-2">
              <span>Multi-Factor Auth (Firebase MFA Factors)</span>
              <span className="font-mono text-[#A6864C] font-semibold">
                {mfaCount > 0 ? `${mfaCount} FACTOR(S) ENROLLED` : 'SUPPORTED (0 ENROLLED)'}
              </span>
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E9E7E2] p-6 space-y-4">
          <h2 className="font-serif text-2xl inline-flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#A6864C]" /> Database Backup &amp; Restore
          </h2>
          <p className="text-xs text-[#5C5C5C] leading-relaxed">
            Download a complete JSON snapshot of properties, directories, CRM leads, enquiries, site visits, financial transactions, staff roles, and CMS settings, or restore properties &amp; directory records from a verified backup file.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="px-5 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-[#C6A66B]" />
              Download Full JSON Backup
            </button>
            <label className="px-5 py-2.5 border border-[#171717] text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer inline-flex items-center gap-2 hover:bg-[#171717] hover:text-white">
              <Upload className="w-4 h-4" />
              {restoring ? 'Restoring...' : 'Restore From JSON Backup'}
              <input
                type="file"
                accept=".json,application/json"
                disabled={restoring}
                onChange={(e) => void handleRestoreFile(e)}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Immutable Audit Trail */}
      <div className="bg-white border border-[#E9E7E2]">
        <div className="p-5 border-b border-[#E9E7E2] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-2xl">Immutable Administrative Audit Log ({auditLogs.length})</h3>
            <p className="text-xs text-[#5C5C5C]">Append-only record of privileged mutations across the platform.</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#737373] absolute left-3 top-2.5" />
            <input
              type="text"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Search actor, action, target..."
              className="w-full pl-9 pr-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
            />
          </div>
        </div>
        <div className="divide-y divide-[#E9E7E2] max-h-[480px] overflow-y-auto">
          {filteredLogs.length === 0 ? (
            <p className="p-8 text-xs text-[#5C5C5C]">No matching audit log events.</p>
          ) : (
            filteredLogs.map((log) => (
              <div key={log.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono text-[11px] font-semibold text-[#A6864C] mr-2">
                    {log.action}
                  </span>
                  <span className="text-[#171717]">{log.summary}</span>
                </div>
                <span className="font-mono text-[11px] text-[#737373]">
                  {log.actorName} ({log.actorRole}) · {formatTimestamp(log.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
