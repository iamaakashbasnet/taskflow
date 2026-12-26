'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/stores/authStore';
import { Alert } from '@/components/Feedback';
import { FormField } from '@/components/FormField';
import { ApiError } from '@/lib/api';
import { formatDate, getInitials, validateEmail, validateName } from '@/lib/validation';

interface FieldErrors {
  name?: string;
  email?: string;
}

export function ProfilePage() {
  const { user, updateProfile } = useAuth();

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Keep the form in sync when the profile is updated or restored from storage.
  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  if (!user) {
    return null;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    const nextErrors: FieldErrors = {};
    const nameError = validateName(name);
    const emailError = validateEmail(email);
    if (nameError) nextErrors.name = nameError;
    if (emailError) nextErrors.email = emailError;
    setErrors(nextErrors);
    if (nameError || emailError) return;

    const changes: { name?: string; email?: string } = {};
    if (name.trim() !== user.name) changes.name = name.trim();
    if (email.trim().toLowerCase() !== user.email) changes.email = email.trim();
    if (changes.name === undefined && changes.email === undefined) {
      setSuccessMessage('Your profile is already up to date.');
      return;
    }

    setSubmitting(true);
    try {
      await updateProfile(changes);
      setSuccessMessage('Profile updated successfully.');
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'EMAIL_ALREADY_REGISTERED') {
          setErrors({ email: 'This email is already used by another account.' });
          setFormError(error.message);
        } else if (error.code === 'VALIDATION_ERROR') {
          const serverErrors: FieldErrors = {};
          for (const issue of error.issues) {
            if (issue.path === 'name') serverErrors.name = issue.message;
            if (issue.path === 'email') serverErrors.email = issue.message;
          }
          setErrors(serverErrors);
          if (!serverErrors.name && !serverErrors.email) {
            setFormError(error.message);
          }
        } else {
          setFormError(error.message);
        }
      } else {
        setFormError('Unable to update your profile. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <div>
          <h1 className="text-[1.65rem] font-bold leading-tight tracking-[-0.02em] max-[420px]:text-[1.45rem]">
            Your account
          </h1>
          <p className="mt-1.5 text-[0.95rem] text-slate-500">
            View your profile and keep your details up to date.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 min-[761px]:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <section
          className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-6 text-center shadow-[0_1px_2px_rgba(15,23,42,0.06)]"
          aria-label="Profile overview"
        >
          <div
            className="mb-2 flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full bg-indigo-100 text-2xl font-bold text-indigo-700"
            aria-hidden="true"
          >
            {getInitials(user.name)}
          </div>
          <h2 className="text-[1.15rem] font-bold leading-[1.35]">{user.name}</h2>
          <p className="break-words text-[0.92rem] text-slate-500">{user.email}</p>
          <span
            className={`mt-1.5 inline-flex items-center rounded-full px-[0.65rem] py-[0.15rem] text-xs font-semibold tracking-[0.02em] ${
              user.role === 'ADMIN' ? 'bg-amber-100 text-amber-800' : 'bg-indigo-50 text-indigo-700'
            }`}
          >
            {user.role === 'ADMIN' ? 'Admin' : 'Member'}
          </span>
          <dl className="mt-5 grid w-full gap-[0.65rem] border-t border-slate-200 pt-4 text-left text-[0.88rem]">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Member since</dt>
              <dd className="font-medium">{formatDate(user.createdAt)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Last updated</dt>
              <dd className="font-medium">{formatDate(user.updatedAt)}</dd>
            </div>
          </dl>
        </section>

        <section
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.06)]"
          aria-labelledby="edit-profile-heading"
        >
          <h2 id="edit-profile-heading" className="text-[1.1rem] font-bold leading-[1.35]">
            Edit profile
          </h2>
          <p className="mb-4 mt-1 text-[0.95rem] text-slate-500">
            Changing your email changes the address you use to sign in.
          </p>

          {formError && <Alert tone="error">{formError}</Alert>}
          {successMessage && <Alert tone="success">{successMessage}</Alert>}

          <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
            <FormField
              label="Full name"
              id="profile-name"
              name="name"
              type="text"
              autoComplete="name"
              value={name}
              error={errors.name}
              onChange={(event) => {
                setName(event.target.value);
                setSuccessMessage(null);
                setErrors((previous) => ({ ...previous, name: undefined }));
              }}
            />
            <FormField
              label="Email"
              id="profile-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              error={errors.email}
              onChange={(event) => {
                setEmail(event.target.value);
                setSuccessMessage(null);
                setErrors((previous) => ({ ...previous, email: undefined }));
              }}
            />
            <div className="mt-1 flex justify-start">
              <button
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-transparent bg-indigo-600 px-[1.15rem] py-[0.65rem] text-[0.92rem] font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-65"
                type="submit"
                disabled={submitting}
              >
                {submitting ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
