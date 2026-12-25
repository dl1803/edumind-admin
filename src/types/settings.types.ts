export const SETTING_KEYS = [
  'embedding_active_version',
  'embedding_dim',
  'retrieval_top_k',
  'retrieval_similarity_threshold',
  'retrieval_time_window_seconds',
  'retrieval_time_weight',
  'ai_qa_daily_limit',
  'ai_summary_daily_limit',
  'chunk_size_tokens',
  'chunk_overlap_tokens',
  'chunk_config_version',
  'upload_max_part_bytes',
  'upload_max_total_bytes',
  'order_ttl_seconds',
  'storage_public_base_url',
  'llm_primary_model',
  'llm_fallback_model',
] as const;

export type SettingKey = (typeof SETTING_KEYS)[number];
export type SettingValue = string | number;
export type SystemSettings = Partial<Record<SettingKey, SettingValue>>;

export interface UpdateSettingsResult {
  updatedKeys: string[];
  message: string;
}
