import type { SettingKey } from '@/types/settings.types';

export type SettingGroupId = 'ai' | 'rag' | 'storage' | 'payment';
export type SettingKind = 'text' | 'integer' | 'decimal' | 'url';

export interface SettingField {
  key: SettingKey;
  label: string;
  group: SettingGroupId;
  kind: SettingKind;
}

export const SETTING_GROUPS: { id: SettingGroupId; title: string }[] = [
  { id: 'ai', title: 'AI & Mô hình ngôn ngữ' },
  { id: 'rag', title: 'Truy xuất RAG & Embedding' },
  { id: 'storage', title: 'Tải lên & Lưu trữ' },
  { id: 'payment', title: 'Thanh toán' },
];

export const SETTING_FIELDS: SettingField[] = [
  { key: 'llm_primary_model', label: 'Mô hình ngôn ngữ chính', group: 'ai', kind: 'text' },
  { key: 'llm_fallback_model', label: 'Mô hình ngôn ngữ dự phòng', group: 'ai', kind: 'text' },
  { key: 'ai_qa_daily_limit', label: 'Hạn mức câu hỏi AI mỗi ngày (mỗi học viên)', group: 'ai', kind: 'integer' },
  { key: 'ai_summary_daily_limit', label: 'Hạn mức tóm tắt AI mỗi ngày (mỗi học viên)', group: 'ai', kind: 'integer' },
  { key: 'retrieval_top_k', label: 'Số đoạn trích xuất tối đa (top K)', group: 'rag', kind: 'integer' },
  { key: 'retrieval_similarity_threshold', label: 'Ngưỡng tương đồng cosine tối thiểu', group: 'rag', kind: 'decimal' },
  { key: 'retrieval_time_window_seconds', label: 'Cửa sổ ưu tiên ngữ cảnh video (giây)', group: 'rag', kind: 'integer' },
  { key: 'retrieval_time_weight', label: 'Trọng số theo thời gian', group: 'rag', kind: 'decimal' },
  { key: 'embedding_active_version', label: 'Phiên bản embedding đang dùng', group: 'rag', kind: 'text' },
  { key: 'embedding_dim', label: 'Số chiều véc-tơ embedding', group: 'rag', kind: 'integer' },
  { key: 'chunk_size_tokens', label: 'Kích thước đoạn (token)', group: 'rag', kind: 'integer' },
  { key: 'chunk_overlap_tokens', label: 'Độ chồng lấp giữa hai đoạn (token)', group: 'rag', kind: 'integer' },
  { key: 'chunk_config_version', label: 'Phiên bản cấu hình chia đoạn', group: 'rag', kind: 'text' },
  { key: 'upload_max_part_bytes', label: 'Kích thước tối đa mỗi phần tải lên (byte)', group: 'storage', kind: 'integer' },
  { key: 'upload_max_total_bytes', label: 'Kích thước tối đa tệp video (byte)', group: 'storage', kind: 'integer' },
  { key: 'storage_public_base_url', label: 'Base URL phân phối tài nguyên', group: 'storage', kind: 'url' },
  { key: 'order_ttl_seconds', label: 'Thời hạn thanh toán đơn hàng (giây)', group: 'payment', kind: 'integer' },
];
