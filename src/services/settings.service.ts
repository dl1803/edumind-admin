import { apiClient } from './api-client';
import { unwrapBody } from '@/lib/unwrap';
import { SETTING_KEYS, type SystemSettings, type UpdateSettingsResult } from '@/types/settings.types';

const SETTINGS_PATH = '/admin/settings';

export interface SettingsApiError {
  status?: number;
  code?: string;
  message?: string;
  details?: Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function pickSettings(raw: unknown): SystemSettings {
  const settings: SystemSettings = {};
  if (!isRecord(raw)) return settings;

  for (const key of SETTING_KEYS) {
    const value = raw[key];
    if (typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value))) {
      settings[key] = value;
    }
  }
  return settings;
}

export function parseSettingsApiError(error: unknown): SettingsApiError {
  if (!isRecord(error)) return {};
  const response = isRecord(error.response) ? error.response : undefined;
  const data = isRecord(response?.data) ? response.data : undefined;
  const body = isRecord(data?.error) ? data.error : undefined;
  const message = typeof body?.message === 'string' ? body.message : error.message;

  return {
    status: typeof response?.status === 'number' ? response.status : undefined,
    code: typeof body?.code === 'string' ? body.code : undefined,
    message: typeof message === 'string' ? message : undefined,
    details: isRecord(body?.details) ? body.details : undefined,
  };
}

export const settingsService = {
  async getSettings(): Promise<SystemSettings> {
    const response = await apiClient.get<unknown>(SETTINGS_PATH);
    const settings = pickSettings(unwrapBody<unknown>(response.data, 'embedding_active_version'));
    if (Object.keys(settings).length === 0) {
      throw new Error('Phản hồi cấu hình hệ thống không có tham số hợp lệ nào.');
    }
    return settings;
  },

  async updateSettings(changed: SystemSettings): Promise<UpdateSettingsResult> {
    const response = await apiClient.put<unknown>(SETTINGS_PATH, { settings: pickSettings(changed) });
    const result = unwrapBody<unknown>(response.data, 'updated_keys');
    if (
      !isRecord(result) ||
      !Array.isArray(result.updated_keys) ||
      !result.updated_keys.every((key) => typeof key === 'string') ||
      typeof result.message !== 'string'
    ) {
      throw new Error('Phản hồi cập nhật cấu hình hệ thống không hợp lệ.');
    }
    return { updatedKeys: result.updated_keys, message: result.message };
  },
};
