import { LogoutButton } from '@/components/auth/LogoutButton';

interface NoAccessProps {
  shopName: string;
}

/** Shown when a signed-in baker opens a kitchen that belongs to another shop. */
export function NoAccess({ shopName }: NoAccessProps) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">No access to {shopName}</h1>
      <p>This kitchen belongs to another baker. Log out and sign in with the right number.</p>
      <LogoutButton className="rounded-full border px-5 py-2 font-semibold" />
    </main>
  );
}
