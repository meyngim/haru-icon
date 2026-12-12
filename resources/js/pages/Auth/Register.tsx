import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import Field from '@/components/Field';
import Layout from '@/components/Layout';

export default function Register() {
  const form = useForm({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    form.post('/register', { onFinish: () => form.reset('password', 'password_confirmation') });
  }

  return (
    <Layout>
      <Head title="Create an account" />
      <div className="container-page flex justify-center py-16">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold tracking-tight">Create an account</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Free. Early access will be an upgrade later.</p>
          <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
            <Field
              id="name"
              label="Name"
              autoComplete="name"
              required
              autoFocus
              value={form.data.name}
              onChange={(e) => form.setData('name', e.target.value)}
              error={form.errors.name}
            />
            <Field
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              required
              value={form.data.email}
              onChange={(e) => form.setData('email', e.target.value)}
              error={form.errors.email}
            />
            <Field
              id="password"
              label="Password"
              type="password"
              autoComplete="new-password"
              required
              value={form.data.password}
              onChange={(e) => form.setData('password', e.target.value)}
              error={form.errors.password}
            />
            <Field
              id="password_confirmation"
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              required
              value={form.data.password_confirmation}
              onChange={(e) => form.setData('password_confirmation', e.target.value)}
              error={form.errors.password_confirmation}
            />
            <button type="submit" className="btn-primary w-full" disabled={form.processing}>
              {form.processing ? 'Creating…' : 'Create account'}
            </button>
          </form>
          <p className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">
            Have an account?{' '}
            <Link href="/login" className="link">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </Layout>
  );
}
