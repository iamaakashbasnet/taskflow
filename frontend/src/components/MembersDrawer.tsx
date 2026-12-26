'use client';

import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/Feedback';
import { SideDrawer } from '@/components/SideDrawer';
import { Button } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { addProjectMember, removeProjectMember } from '@/lib/taskflowApi';
import type { ProjectDetails } from '@/types';

export function MembersDrawer({
  project,
  token,
  canManage,
  onClose,
  onChanged,
}: {
  project: ProjectDetails;
  token: string;
  canManage: boolean;
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const [memberEmail, setMemberEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleAddMember = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await addProjectMember(token, project.id, memberEmail.trim());
      setMemberEmail('');
      await onChanged();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to add the member.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SideDrawer title="Members" subtitle={project.name} onClose={onClose}>
      {error && <Alert>{error}</Alert>}
      <ul className="mb-5 grid gap-3">
        {project.members.map((member) => (
          <li key={member.userId} className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 px-3 py-2">
            <span>
              <span className="block text-sm font-semibold text-slate-900">{member.name}</span>
              <span className="block text-xs text-slate-500">{member.email}</span>
            </span>
            {canManage && member.userId !== project.createdById && (
              <button
                type="button"
                className="text-xs font-semibold text-red-600"
                onClick={async () => {
                  try {
                    await removeProjectMember(token, project.id, member.userId);
                    await onChanged();
                  } catch (caught) {
                    setError(caught instanceof ApiError ? caught.message : 'Unable to remove the member.');
                  }
                }}
              >
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
      {canManage && (
        <form className="grid gap-2" onSubmit={handleAddMember}>
          <label className="text-[0.87rem] font-semibold text-slate-900" htmlFor="member-email">
            Add member
          </label>
          <input
            id="member-email"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            type="email"
            placeholder="member@example.com"
            value={memberEmail}
            onChange={(event) => setMemberEmail(event.target.value)}
            required
          />
          <Button type="submit" variant="secondary" disabled={submitting}>
            {submitting ? 'Adding...' : 'Add member'}
          </Button>
        </form>
      )}
    </SideDrawer>
  );
}
