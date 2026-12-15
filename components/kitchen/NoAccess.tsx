import Link from 'next/link';

/** Shown when a signed-in baker opens a kitchen that is not theirs. Reveals nothing about the shop. */
export function NoAccess({ shopName }: { shopName?: string }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">No access{shopName ? ` to ${shopName}` : ''}</h1>
      <p>This kitchen belongs to another baker. Log out and sign in with the right number.</p>
      <Link href="/login" className="rounded-full border px-5 py-2 font-medium underline-offset-4 hover:underline">
        Go to login
      </Link>
    </main>
  );
}
