import { supabase } from '@/lib/supabase';

/**
 * Checks if user profile and subscription exist in the database
 * Note: We don't create them here - the database trigger handles that
 * This is just a verification function
 */
export async function ensureUserProfile(userId: string, email: string) {
  // Check if user profile exists (trigger should have created it)
  const { data: existingUser, error: userError } = await supabase
    .from('users')
    .select('id')
    .eq('id', userId)
    .single();

  if (userError && userError.code === 'PGRST116') {
    // User profile doesn't exist yet - trigger might still be processing
    // Wait a bit and check again
    await new Promise((resolve) => setTimeout(resolve, 2000));
    
    const { data: retryUser, error: retryError } = await supabase
      .from('users')
      .select('id')
      .eq('id', userId)
      .single();

    if (retryError && retryError.code === 'PGRST116') {
      console.warn('User profile not found after signup - trigger may have failed. User ID:', userId);
      // Don't try to create it - RLS will block it
      // The trigger should handle this, or it needs to be fixed in Supabase
    }
  }

  // Check if subscription exists (trigger should have created it)
  const { data: existingSub, error: subError } = await supabase
    .from('subscriptions')
    .select('id')
    .eq('user_id', userId)
    .single();

  if (subError && subError.code === 'PGRST116') {
    // Subscription doesn't exist yet - trigger might still be processing
    // Wait a bit and check again
    await new Promise((resolve) => setTimeout(resolve, 1000));
    
    const { data: retrySub, error: retrySubError } = await supabase
      .from('subscriptions')
      .select('id')
      .eq('user_id', userId)
      .single();

    if (retrySubError && retrySubError.code === 'PGRST116') {
      console.warn('Subscription not found after signup - trigger may have failed. User ID:', userId);
      // Don't try to create it - RLS will block it
      // The trigger should handle this
    }
  }
}

