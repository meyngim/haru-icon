import { Head, Link } from '@inertiajs/react';
import { Haruicon } from '@haruicon/react';
import Layout from '@/components/Layout';
import type { Plan } from '@/types';

interface Props {
  account: {
    name: string;
    email: string;
    plan: Plan;
    earlyAccess: boolean;
    memberSince: string | null;
  };
}

export default function Account({ account }: Props) {
  return (
    <Layout>
      <Head title="Account" />
      <div className="container-page py-16">
        <div className="max-w-xl">
          <h1 className="text-3xl font-semibold tracking-tight">Account</h1>

          <dl className="card mt-8 divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
            <Row label="Name" value={account.name} />
            <Row label="Email" value={account.email} />
            <Row label="Plan" value={account.plan === 'early' ? 'Early access' : 'Free'} />
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <dt className="text-zinc-500 dark:text-zinc-400">Early access</dt>
              <dd className="flex items-center gap-2">
                <Haruicon
                  name={account.earlyAccess ? 'check' : 'lock'}
                  state={account.earlyAccess ? 'success' : 'idle'}
                  size={18}
                  trigger="none"
                />
                {account.earlyAccess ? 'On. You see new icons first.' : 'Off'}
              </dd>
            </div>
            {account.memberSince ? <Row label="Member since" value={account.memberSince} /> : null}
          </dl>

          <div className="mt-8 flex flex-wrap gap-3">
            {account.earlyAccess ? (
              <Link href="/icons" className="btn-primary">
                Browse icons
              </Link>
            ) : (
              <Link href="/pricing" className="btn-primary">
                About early access
              </Link>
            )}
            <Link href="/logout" method="post" as="button" className="btn-secondary haru-group">
              <Haruicon name="log-out" size={16} trigger="group" />
              Log out
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <dt className="text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}
