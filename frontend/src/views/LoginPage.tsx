'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useAuth } from '@/stores/authStore';
import { Brand } from '@/components/Brand';
import { Alert } from '@/components/Feedback';
import { FormField } from '@/components/FormField';
import { ApiError } from '@/lib/api';
import { validateEmail, validatePassword } from '@/lib/validation';

interface FieldErrors {
  email?: string;
  password?: string;
}

export function LoginPage() {
  const { login, sessionMessage } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const nextErrors: FieldErrors = {};
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    if (emailError) nextErrors.email = emailError;
    if (passwordError) nextErrors.password = passwordError;
    setErrors(nextErrors);
    if (emailError || passwordError) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace('/');
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'VALIDATION_ERROR') {
          const serverErrors: FieldErrors = {};
          for (const issue of error.issues) {
            if (issue.path === 'email') serverErrors.email = issue.message;
            if (issue.path === 'password') serverErrors.password = issue.message;
          }
          setErrors(serverErrors);
          if (!serverErrors.email && !serverErrors.password) {
            setFormError(error.message);
          }
        } else {
          setFormError(error.message);
        }
      } else {
        setFormError('Unable to sign in. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(900px_500px_at_10%_-10%,#e0e7ff_0%,transparent_60%),radial-gradient(700px_400px_at_100%_110%,#dbeafe_0%,transparent_55%),#f4f6fb] px-4 py-8">
      <div className="w-full max-w-[420px] rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_10px_30px_rgba(15,23,42,0.08)] min-[761px]:p-8">
        <Brand className="mb-6" />
        <h1 className="mb-1.5 text-[1.65rem] font-bold leading-tight tracking-[-0.02em] max-[420px]:text-[1.45rem]">
          Welcome back
        </h1>
        <p className="mb-6 text-[0.95rem] text-slate-500">Sign in to view and update your account.</p>

        {sessionMessage && <Alert tone="info">{sessionMessage}</Alert>}
        {formError && <Alert tone="error">{formError}</Alert>}

        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <FormField
            label="Email"
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            error={errors.email}
            onChange={(event) => {
              setEmail(event.target.value);
              setErrors((previous) => ({ ...previous, email: undefined }));
            }}
          />
          <FormField
            label="Password"
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            error={errors.password}
            onChange={(event) => {
              setPassword(event.target.value);
              setErrors((previous) => ({ ...previous, password: undefined }));
            }}
          />
          <button
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-transparent bg-indigo-600 px-[1.15rem] py-[0.65rem] text-[0.92rem] font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-65"
            type="submit"
            disabled={submitting}
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-[0.9rem] text-slate-500">
          New to TaskFlow?{' '}
          <Link className="font-medium text-indigo-600 hover:underline" href="/register">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
