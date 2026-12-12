import { Head, Link, usePage } from '@inertiajs/react';
import { Haruicon, type IconName } from '@haruicon/react';
import type { ReactNode } from 'react';
import Layout from '@/components/Layout';

const faq = [
  {
    q: 'Is it really free?',
    a: 'Yes. Every released icon is free, with MIT code and CC0 artwork. Early access only pays for getting new icons first.',
  },
  {
    q: 'What happens to early icons?',
    a: 'They become free for everyone after a few weeks.',
  },
  {
    q: 'Can I use it commercially?',
    a: 'Yes, in any project, with no attribution needed.',
  },
];

function Plan({
  name,
  price,
  note,
  features,
  action,
  highlight = false,
}: {
  name: string;
  price: string;
  note: string;
  features: Array<[IconName, string]>;
  action: ReactNode;
  highlight?: boolean;
}) {
  return (
    <div className={`card flex flex-col p-8 ${highlight ? 'border-accent ring-1 ring-accent dark:border-accent' : ''}`}>
      <h2 className="text-lg font-semibold">{name}</h2>
      <p className="mt-4 text-3xl font-semibold tracking-tight">{price}</p>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{note}</p>
      <ul className="mt-8 flex-1 space-y-3 text-sm">
        {features.map(([icon, text]) => (
          <li key={text} className="flex items-start gap-3">
            <Haruicon name={icon} size={18} trigger="none" className="mt-px text-zinc-500 dark:text-zinc-400" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
      <div className="mt-8">{action}</div>
    </div>
  );
}

export default function Pricing() {
  const { auth } = usePage().props;
  const user = auth.user;

  let earlyAction: ReactNode;
  if (!user) {
    earlyAction = (
      <Link href="/register" className="btn-primary w-full">
        Create an account
      </Link>
    );
  } else if (user.plan === 'early') {
    earlyAction = (
      <button type="button" className="btn-secondary w-full" disabled>
        You have early access
      </button>
    );
  } else {
    earlyAction = (
      <button type="button" className="btn-primary w-full" disabled aria-describedby="payments-note">
        Payments coming soon
      </button>
    );
  }

  return (
    <Layout>
      <Head title="Pricing" />

      <div className="container-page py-16">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-semibold tracking-tight">Pricing</h1>
          <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
            The library is free. Early access gets you new icons first.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <Plan
            name="Free"
            price="$0"
            note="Forever"
            features={[
              ['check', 'All released icons'],
              ['file', 'MIT code and CC0 artwork'],
              ['share', 'React, Flutter and SVG'],
            ]}
            action={
              <Link href="/icons" className="btn-secondary w-full">
                Browse icons
              </Link>
            }
          />
          <Plan
            name="Early access"
            price="$5/month"
            note="Coming soon"
            highlight
            features={[
              ['star', 'New icons and video packs weeks before release'],
              ['bell', 'Priority icon requests'],
              ['mail', 'Email support'],
            ]}
            action={
              <>
                {earlyAction}
                {user && user.plan !== 'early' ? (
                  <p id="payments-note" className="mt-2 text-center text-xs text-zinc-500 dark:text-zinc-400">
                    We are not taking payments yet.
                  </p>
                ) : null}
              </>
            }
          />
        </div>

        <section className="mt-20 max-w-2xl" aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="text-xl font-semibold">
            Questions
          </h2>
          <div className="mt-6 divide-y divide-zinc-200 border-y border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {faq.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span className="transition-transform group-open:rotate-180" aria-hidden>
                    <Haruicon name="chevron-down" size={18} trigger="none" />
                  </span>
                </summary>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
}
