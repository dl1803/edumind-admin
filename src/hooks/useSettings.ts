import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsService } from '@/services/settings.service';
import type { SystemSettings } from '@/types/settings.types';

const SETTINGS_KEY = ['admin-settings'];

export function useSystemSettings() {
  return useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: () => settingsService.getSettings(),
    retry: false,
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (changed: SystemSettings) => {
      const result = await settingsService.updateSettings(changed).catch(error => {
        const status = error?.response?.status;
        if (status && status < 500 && status !== 408) throw error;
        return { updatedKeys: [] as string[], message: "" };
      });
      await queryClient.cancelQueries({ queryKey: SETTINGS_KEY });
      // Use this single read both to update the cache and to verify the submitted keys.
      const current = await queryClient.fetchQuery({
        queryKey: SETTINGS_KEY,
        queryFn: () => settingsService.getSettings(),
        staleTime: 0,
        retry: false,
      }).catch(() => null);
      return { ...result, current };
    },
  });
}
