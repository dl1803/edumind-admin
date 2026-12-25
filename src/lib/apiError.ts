import type { AxiosError } from 'axios';

const STATUS_MESSAGES: Record<number, string> = {
  400: 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.',
  401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy dữ liệu yêu cầu.',
  409: 'Dữ liệu bị xung đột. Vui lòng tải lại trang và thử lại.',
  413: 'Tệp tải lên quá lớn.',
  429: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.',
};

export function toFriendlyMessage(error: AxiosError): string {
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return 'Máy chủ phản hồi quá lâu. Vui lòng thử lại.';
  }
  const status = error.response?.status;
  if (!status) return 'Mất kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.';
  if (status >= 500) return 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.';
  return STATUS_MESSAGES[status] ?? 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}
