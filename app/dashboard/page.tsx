import { redirect } from 'next/navigation';
import { DashboardView, type DashboardStats } from '@/components/dashboard/DashboardView';
import { createClient } from '@/lib/supabase/server';

const emptyStats: DashboardStats = {
  total_tournaments: 0,
  total_points: 0,
  questions_answered: 0,
  correct_answers: 0,
  accuracy: 0,
  completed_tournaments: 0,
  wins: 0,
  win_rate: 0,
  wallet_balance: 0,
  upcoming_tournaments: [],
  recent_games: [],
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/auth/signin?next=%2Fdashboard');
  }

  const { error: walletError } = await supabase.rpc('ensure_user_wallet');
  const { data, error: statsError } = await supabase.rpc('get_my_dashboard_stats');
  const loadError = walletError || statsError;

  return (
    <DashboardView
      displayName={user.user_metadata?.full_name || user.email?.split('@')[0] || 'Student'}
      stats={data ? { ...emptyStats, ...(data as Partial<DashboardStats>) } : emptyStats}
      loadError={loadError ? 'Your dashboard data could not be loaded. Please refresh to try again.' : null}
    />
  );
}