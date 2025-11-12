'use server';

import type { UserData } from '@/types';
import { getSupabaseServer } from '@/lib/supabase';
import { toCamelCase, convertDates } from '@/lib/supabase-data-service';

export async function getUserData(userId: string): Promise<UserData | null> {
  console.log(`[SUPABASE] Getting user data for: ${userId}`);
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();
  
  if (error || !data) {
    console.error(`[SUPABASE] Error fetching user:`, error);
    return null;
  }
  
  const user = convertDates(toCamelCase(data));
  return {
    ...user,
    uid: user.uid || user.id,
    displayName: user.displayName,
    role: user.role || 'user', // Ensure role is always set
  } as UserData;
}

export async function getUserByEmail(email: string): Promise<UserData | null> {
  console.log(`[SUPABASE] Getting user data for email: ${email}`);
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .single();
  
  if (error || !data) {
    if (error?.code === 'PGRST116') {
      // No rows returned
      return null;
    }
    console.error(`[SUPABASE] Error fetching user by email:`, error);
    return null;
  }
  
  const user = convertDates(toCamelCase(data));
  return {
    ...user,
    uid: user.uid || user.id,
    displayName: user.displayName,
    role: user.role || 'user', // Ensure role is always set
  } as UserData;
}

export async function setUserData(data: Omit<UserData, 'id' | 'createdAt' | 'updatedAt' | 'uid'>): Promise<UserData> {
  console.log(`[SUPABASE] Creating user:`, data);
  const supabase = getSupabaseServer();
  
  const { toSnakeCase } = await import('@/lib/supabase-data-service');
  const dbData: any = {
    uid: `user_${Date.now()}`,
    email: data.email,
    display_name: data.displayName,
    role: data.role || 'user',
    password_hash: data.passwordHash,
    preferences: data.preferences || {},
  };
  
  const { data: newUser, error } = await supabase
    .from('users')
    .insert(dbData)
    .select()
    .single();
  
  if (error || !newUser) {
    console.error(`[SUPABASE] Error creating user:`, error);
    throw new Error(`Failed to create user: ${error?.message || 'Unknown error'}`);
  }
  
  const user = convertDates(toCamelCase(newUser));
  return {
    ...user,
    uid: user.uid || user.id,
    displayName: user.displayName,
  } as UserData;
}

export async function updateUserData(userId: string, data: Partial<Omit<UserData, 'id' | 'createdAt'>>): Promise<void> {
  console.log(`[SUPABASE] Updating user data for: ${userId}`, data);
  const supabase = getSupabaseServer();
  
  const { toSnakeCase } = await import('@/lib/supabase-data-service');
  const updateData: any = {};
  
  if (data.displayName !== undefined) updateData.display_name = data.displayName;
  if (data.email !== undefined) updateData.email = data.email;
  if (data.role !== undefined) updateData.role = data.role;
  if (data.passwordHash !== undefined) updateData.password_hash = data.passwordHash;
  if (data.preferences !== undefined) updateData.preferences = data.preferences;
  
  updateData.updated_at = new Date().toISOString();
  
  const { error } = await supabase
    .from('users')
    .update(updateData)
    .eq('id', userId);
  
  if (error) {
    console.error(`[SUPABASE] Error updating user:`, error);
    throw new Error(`Failed to update user: ${error.message}`);
  }
}

export async function getUsers(
  lastVisible?: any,
  pageSize: number = 15
): Promise<{ users: UserData[], nextLastVisible: any | null }> {
  console.log("[SUPABASE] Fetching users...");
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(pageSize);
  
  if (error) {
    console.error(`[SUPABASE] Error fetching users:`, error);
    return { users: [], nextLastVisible: null };
  }
  
  const users = (data || []).map(user => {
    const converted = convertDates(toCamelCase(user));
    return {
      ...converted,
      uid: converted.uid || converted.id,
      displayName: converted.displayName,
    } as UserData;
  });
  
  return { users, nextLastVisible: null };
}

export async function updateUserRole(userId: string, role: 'user' | 'admin' | 'super_admin', currentUserRole?: 'user' | 'admin' | 'super_admin'): Promise<void> {
  console.log(`[SUPABASE] Updating role for user ${userId} to ${role}`);
  const supabase = getSupabaseServer();
  
  // Get the user being updated
  const user = await getUserData(userId);
  if (!user) {
    throw new Error("User not found");
  }
  
  // Protection: Only super_admin can change roles to/from super_admin
  if (user.role === 'super_admin' && role !== 'super_admin') {
    throw new Error("Cannot change super_admin role. Only super_admin can modify super_admin accounts.");
  }
  
  if (user.role !== 'super_admin' && role === 'super_admin') {
    if (currentUserRole !== 'super_admin') {
      throw new Error("Only super_admin can assign super_admin role.");
    }
  }
  
  const { error } = await supabase
    .from('users')
    .update({ 
      role,
      updated_at: new Date().toISOString()
    })
    .eq('id', userId);
  
  if (error) {
    console.error(`[SUPABASE] Error updating user role:`, error);
    throw new Error(`Failed to update user role: ${error.message}`);
  }
}
