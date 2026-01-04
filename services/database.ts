import { supabase } from '@/lib/supabase';

// Types
export interface Task {
  id: string;
  user_id: string;
  task_description: string;
  time_limit: number;
  first_step: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCompletion {
  id: string;
  task_id: string;
  user_id: string;
  completed_at: string;
  verification_status: 'pending' | 'verified' | 'failed';
  proof_image_url: string | null;
  created_at: string;
}

export interface CompletionStats {
  today: number;
  last7Days: number;
  last30Days: number;
}

// Task functions
export async function createTask(
  taskDescription: string,
  timeLimit: number,
  firstStep?: string
): Promise<{ data: Task | null; error: any }> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: { message: 'User not authenticated' } };
  }

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: user.id,
      task_description: taskDescription,
      time_limit: timeLimit,
      first_step: firstStep || null,
    })
    .select()
    .single();

  return { data, error };
}

export async function getTasks(): Promise<{ data: Task[] | null; error: any }> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: { message: 'User not authenticated' } };
  }

  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  return { data, error };
}

export async function updateTask(
  taskId: string,
  updates: Partial<Task>
): Promise<{ data: Task | null; error: any }> {
  const { data, error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', taskId)
    .select()
    .single();

  return { data, error };
}

// Task completion functions
export async function createTaskCompletion(
  taskId: string,
  verificationStatus: 'pending' | 'verified' | 'failed' = 'pending',
  proofImageUrl?: string
): Promise<{ data: TaskCompletion | null; error: any }> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: { message: 'User not authenticated' } };
  }

  const { data, error } = await supabase
    .from('task_completions')
    .insert({
      task_id: taskId,
      user_id: user.id,
      verification_status: verificationStatus,
      proof_image_url: proofImageUrl || null,
    })
    .select()
    .single();

  return { data, error };
}

export async function getCompletionStats(): Promise<{
  data: CompletionStats | null;
  error: any;
}> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: { message: 'User not authenticated' } };
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  // Get today's completions
  const { data: todayData, error: todayError } = await supabase
    .from('task_completions')
    .select('id')
    .eq('user_id', user.id)
    .eq('verification_status', 'verified')
    .gte('completed_at', today.toISOString());

  if (todayError) {
    return { data: null, error: todayError };
  }

  // Get last 7 days completions
  const { data: last7Data, error: last7Error } = await supabase
    .from('task_completions')
    .select('id')
    .eq('user_id', user.id)
    .eq('verification_status', 'verified')
    .gte('completed_at', last7Days.toISOString());

  if (last7Error) {
    return { data: null, error: last7Error };
  }

  // Get last 30 days completions
  const { data: last30Data, error: last30Error } = await supabase
    .from('task_completions')
    .select('id')
    .eq('user_id', user.id)
    .eq('verification_status', 'verified')
    .gte('completed_at', last30Days.toISOString());

  if (last30Error) {
    return { data: null, error: last30Error };
  }

  return {
    data: {
      today: todayData?.length || 0,
      last7Days: last7Data?.length || 0,
      last30Days: last30Data?.length || 0,
    },
    error: null,
  };
}

export async function getCompletions(): Promise<{
  data: TaskCompletion[] | null;
  error: any;
}> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: { message: 'User not authenticated' } };
  }

  const { data, error } = await supabase
    .from('task_completions')
    .select('*')
    .eq('user_id', user.id)
    .order('completed_at', { ascending: false });

  return { data, error };
}

// Subscription functions
export async function getSubscriptionStatus(): Promise<{
  data: { status: string } | null;
  error: any;
}> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: { message: 'User not authenticated' } };
  }

  const { data, error } = await supabase
    .from('subscriptions')
    .select('status')
    .eq('user_id', user.id)
    .single();

  if (error && error.code !== 'PGRST116') {
    // PGRST116 is "no rows returned", which is fine for new users
    return { data: null, error };
  }

  return {
    data: { status: data?.status || 'free' },
    error: null,
  };
}

/**
 * SERVER-SIDE ONLY: Update subscription status
 * 
 * This function should ONLY be called from:
 * - Supabase Edge Functions (webhook handlers)
 * - RevenueCat webhooks
 * - Server-side code
 * 
 * Users CANNOT call this from the client - RLS policies prevent it
 * Subscription status is managed entirely by RevenueCat webhooks
 */
export async function updateSubscriptionStatus(
  status: 'free' | 'active' | 'canceled' | 'past_due',
  stripeCustomerId?: string,
  stripeSubscriptionId?: string
): Promise<{ data: any; error: any }> {
  // This function should only be called server-side
  // Client-side calls will fail due to RLS policies
  
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: { message: 'User not authenticated' } };
  }

  // This will only work if called from a server-side context (Edge Function, webhook)
  // Client-side calls will be blocked by RLS
  const { data, error } = await supabase
    .from('subscriptions')
    .upsert({
      user_id: user.id,
      status,
      stripe_customer_id: stripeCustomerId || null,
      stripe_subscription_id: stripeSubscriptionId || null,
    }, {
      onConflict: 'user_id',
    })
    .select()
    .single();

  return { data, error };
}

// Profile functions
export type TimeRange = 'today' | '7days' | '30days' | '1year' | 'max';

export async function getCompletionCountForRange(
  range: TimeRange
): Promise<{ data: number | null; error: any }> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: { message: 'User not authenticated' } };
  }

  const now = new Date();
  let startDate: Date | null = null;

  switch (range) {
    case 'today':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case '7days':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case '30days':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case '1year':
      startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      break;
    case 'max':
      startDate = null; // No date filter - get all
      break;
  }

  let query = supabase
    .from('task_completions')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('verification_status', 'verified');

  if (startDate) {
    query = query.gte('completed_at', startDate.toISOString());
  }

  const { count, error } = await query;

  if (error) {
    return { data: null, error };
  }

  return { data: count || 0, error: null };
}

export async function updateUserProfile(updates: {
  email?: string;
  profile_picture_url?: string | null;
}): Promise<{ data: any; error: any }> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: { message: 'User not authenticated' } };
  }

  // Update email in auth if provided
  if (updates.email && updates.email !== user.email) {
    const { error: emailError } = await supabase.auth.updateUser({
      email: updates.email,
    });
    if (emailError) {
      return { data: null, error: emailError };
    }
  }

  // Update profile in users table
  const profileUpdates: any = {};
  if (updates.profile_picture_url !== undefined) {
    profileUpdates.profile_picture_url = updates.profile_picture_url;
  }

  if (Object.keys(profileUpdates).length > 0) {
    const { data, error } = await supabase
      .from('users')
      .update(profileUpdates)
      .eq('id', user.id)
      .select()
      .single();

    if (error) {
      return { data: null, error };
    }

    return { data, error: null };
  }

  return { data: null, error: null };
}

export async function updateUserPassword(
  newPassword: string
): Promise<{ data: any; error: any }> {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    return { data: null, error };
  }

  return { data: { success: true }, error: null };
}

export async function getUserProfile(): Promise<{
  data: { email: string; profile_picture_url: string | null } | null;
  error: any;
}> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: { message: 'User not authenticated' } };
  }

  // Get profile picture from users table
  const { data, error } = await supabase
    .from('users')
    .select('profile_picture_url')
    .eq('id', user.id)
    .single();

  // Use auth user's email (email is stored in auth.users, not public.users)
  const email = user.email || '';
  const profile_picture_url = data?.profile_picture_url || null;

  if (error && error.code !== 'PGRST116') {
    // PGRST116 is "no rows returned", which is fine - we'll use defaults
    return { data: { email, profile_picture_url }, error: null };
  }

  return { data: { email, profile_picture_url }, error: null };
}

export async function getCompletionDates(): Promise<{
  data: string[] | null;
  error: any;
}> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: { message: 'User not authenticated' } };
  }

  const { data, error } = await supabase
    .from('task_completions')
    .select('completed_at')
    .eq('user_id', user.id)
    .eq('verification_status', 'verified')
    .order('completed_at', { ascending: false });

  if (error) {
    return { data: null, error };
  }

  // Extract just the dates (YYYY-MM-DD format) from the timestamps
  const dates = (data || []).map((completion) => {
    const date = new Date(completion.completed_at);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  });

  // Remove duplicates (in case multiple tasks were completed on the same day)
  const uniqueDates = Array.from(new Set(dates));

  return { data: uniqueDates, error: null };
}
