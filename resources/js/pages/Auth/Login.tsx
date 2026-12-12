import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import Field from '@/components/Field';
import Layout from '@/components/Layout';

export default function Login() {
  const form = useForm({
    email: '',
    password: '',
    remember: false,
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    form.post('/login', { onFinish: () => form.reset('password') });
  }

  return (
    <Layout>
      <Head title="Log in" />
      <div className="container-page flex justify-center py-16">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold tracking-tight">Log in</h1>
          <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
            <Field
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              required
              autoFocus
              value={form.data.email}
              onChange={(e) => form.setData('email', e.target.value)}
              error={form.errors.email}
            />
            <Field
              id="password"
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              value={form.data.password}
              onChange={(e) => form.setData('password', e.target.value)}
              error={form.errors.password}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="remember"
                checked={form.data.remember}
                onChange={(e) => form.setData('remember', e.target.checked)}
                className="size-4 rounded accent-[var(--color-accent-ink)]"
              />
              Remember me
            </label>
            <button type="submit" className="btn-primary w-full" disabled={form.processing}>
              {form.processing ? 'Logging in…' : 'Log in'}
            </button>
          </form>
          <p className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">
            New here?{' '}
            <Link href="/register" className="link">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </Layout>
  );
}
