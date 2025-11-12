'use server';

import type { HomepageConfig, SiteSettings, ContactInfo, FooterConfig, SiteSettingsInput, HomepageConfigInput, PageContent, HeaderConfig } from '@/types';
import { getSupabaseServer } from '@/lib/supabase';
import { toCamelCase, convertDates } from '@/lib/supabase-data-service';
import { unstable_noStore as noStore } from 'next/cache';

async function getSetting(key: string): Promise<any> {
  noStore();
  const supabase = getSupabaseServer();
  
  const { data, error } = await supabase
    .from('settings')
    .select('value')
    .eq('key', key)
    .single();
  
  if (error || !data) {
    return null;
  }
  
  return data.value;
}

async function setSetting(key: string, value: any): Promise<void> {
  const supabase = getSupabaseServer();
  
  const { error } = await supabase
    .from('settings')
    .upsert({
      key,
      value,
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'key'
    });
  
  if (error) {
    console.error(`[SUPABASE] Error setting ${key}:`, error);
    throw new Error(`Failed to set ${key}: ${error.message}`);
  }
}

export async function getHomepageConfig(): Promise<HomepageConfig> {
  try {
    const config = await getSetting('homepageConfig');
    if (!config) {
      // Return default config
      return {
        id: 'main',
        heroImageURL: '',
        showFeaturedCollection: true,
        showFeaturedDrop: true,
        showFeaturedCategories: false,
        updatedAt: new Date(),
      };
    }
    return convertDates(toCamelCase(config)) as HomepageConfig;
  } catch (error) {
    console.error("[SUPABASE] Error fetching homepage config:", error);
    throw error;
  }
}

export async function updateHomepageConfig(configData: HomepageConfigInput): Promise<HomepageConfig> {
  try {
    const currentConfig = await getHomepageConfig();
    const updatedConfig = {
      ...currentConfig,
      ...configData,
      updatedAt: new Date(),
    };
    
    await setSetting('homepageConfig', updatedConfig);
    return updatedConfig;
  } catch (error) {
    console.error("[SUPABASE] Error updating homepage config:", error);
    throw error;
  }
}

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const settings = await getSetting('siteSettings');
    if (!settings) {
      // Return default settings
      return {
        siteBannerText: '',
        showSiteBanner: false,
        contactInfo: { email: '', phone: '', address: '' },
        headerConfig: { links: [] },
        footerConfig: { columns: [] },
        activeTheme: 'regalMinimalism',
        themeContent: {},
        pageContent: {},
        updatedAt: new Date(),
      };
    }
    return convertDates(toCamelCase(settings)) as SiteSettings;
  } catch (error) {
    console.error("[SUPABASE] Error fetching site settings:", error);
    throw error;
  }
}

export async function updateSiteSettings(settingsData: Partial<SiteSettingsInput>): Promise<SiteSettings> {
  try {
    const currentSettings = await getSiteSettings();
    
    // Handle nested themeContent object
    if (settingsData.themeContent) {
      currentSettings.themeContent = {
        ...currentSettings.themeContent,
        ...settingsData.themeContent,
      };
      delete (settingsData as any).themeContent;
    }

    // Handle legacy pageContent object
    if (settingsData.pageContent) {
      currentSettings.pageContent = {
        ...currentSettings.pageContent,
        ...settingsData.pageContent,
      };
      delete (settingsData as any).pageContent;
    }

    const updatedSettings = {
      ...currentSettings,
      ...settingsData,
      updatedAt: new Date(),
    };
    
    await setSetting('siteSettings', updatedSettings);
    return updatedSettings;
  } catch (error) {
    console.error("[SUPABASE] Error updating site settings:", error);
    throw error;
  }
}

export async function getContactInfo(): Promise<ContactInfo> {
  const settings = await getSiteSettings();
  return settings.contactInfo || { email: '', phone: '', address: '' };
}


export async function getCacheSettings(): Promise<{ disableCache: boolean; cacheBuster?: string }> {
  const settings = await getSiteSettings();
  const disableCache = (settings as any).developerMode_disableCache || false;
  const cacheBuster = settings.updatedAt ? new Date(settings.updatedAt).getTime().toString() : undefined;
  
  return { 
    disableCache,
    cacheBuster,
  };
}

export async function getPageContent(): Promise<PageContent> {
  const settings = await getSiteSettings();
  const activeTheme = settings.activeTheme || 'regalMinimalism';
  const themeContent = settings.themeContent?.[activeTheme];
  
  return themeContent || settings.pageContent || {};
}
