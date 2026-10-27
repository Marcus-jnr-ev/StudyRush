import { createClient } from './client';

export async function requireAuthenticatedUser() {
  const supabase = createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (user && !userError) {
    return user;
  }

  throw new Error('Please sign in to continue.');
}

export async function requireAuthenticatedUserForServer(supabase: {
  auth: {
    getUser: () => Promise<{ data: { user: any | null }; error: any | null }>;
  };
}) {
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (user && !userError) {
    return user;
  }

  throw new Error('Please sign in to continue.');
}
