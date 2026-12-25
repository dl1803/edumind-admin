import { z } from 'zod';
import type { SettingKey } from '@/types/settings.types';

const requiredText = z
  .string({ required_error: 'Không được để trống', invalid_type_error: 'Không được để trống' })
  .trim()
  .min(1, 'Không được để trống');

const numberOptions = { required_error: 'Không được để trống', invalid_type_error: 'Nhập số hợp lệ' };
const numeric = z.number(numberOptions).finite('Nhập số hợp lệ');
const integer = numeric.int('Phải là số nguyên');
const positiveInt = integer.positive('Phải lớn hơn 0');

export const SETTING_FIELD_SCHEMAS: Record<SettingKey, z.ZodTypeAny> = {
  embedding_active_version: requiredText,
  embedding_dim: positiveInt,
  retrieval_top_k: positiveInt,
  retrieval_similarity_threshold: numeric.min(0, 'Từ 0 đến 1').max(1, 'Từ 0 đến 1'),
  retrieval_time_window_seconds: positiveInt,
  retrieval_time_weight: numeric.min(0, 'Không được âm'),
  ai_qa_daily_limit: positiveInt,
  ai_summary_daily_limit: positiveInt,
  chunk_size_tokens: positiveInt,
  chunk_overlap_tokens: integer.min(0, 'Không được âm'),
  chunk_config_version: requiredText,
  upload_max_part_bytes: positiveInt,
  upload_max_total_bytes: positiveInt,
  order_ttl_seconds: positiveInt,
  storage_public_base_url: requiredText.url('URL không hợp lệ'),
  llm_primary_model: requiredText,
  llm_fallback_model: requiredText,
};

export function buildSettingsSchema(keys: readonly SettingKey[]) {
  return z.object(Object.fromEntries(keys.map((key) => [key, SETTING_FIELD_SCHEMAS[key]])));
}
