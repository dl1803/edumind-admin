// Mỗi lần mở trang dùng một bộ dữ liệu mới. Chỉ xử lý yêu cầu đã biết.
const date = '2026-12-18T03:00:00Z';
const category = { id: 'cat-1', name: 'Dữ liệu', slug: 'du-lieu', course_count: 24 };
const instructor = {
  id: 'i1', name: 'Giảng viên 01', title: 'Kỹ thuật', is_active: true,
  courses_count: 1, courses: [], created_at: date,
};
const student = {
  id: 's1', full_name: 'Học viên 01', role: 'student', is_verified: true,
  is_locked: false, created_at: date, total_study_hours: 4, total_attempts_count: 2,
};
const lesson = { id: 'les-01', title: 'Đọc bảng dữ liệu', duration: 20, pipeline_status: 'completed' };
const video = {
  video_id: 'v1', lesson_id: lesson.id, lesson_title: lesson.title, started_at: date,
  overall_status: 'completed', duration_seconds: 20,
  steps: ['upload', 'transcode', 'transcribe', 'index'].map(step => ({ step, status: 'completed' })),
};
const chart = [{ date: '2026-12-17', value: 0 }, { date: '2026-12-18', value: 120000 }];
const list = data => ({ data, total: data.length, page: 1, page_size: 10, total_pages: 1 });

module.exports = function fixtures(scenario) {
  const courses = Array.from({ length: 24 }, (_, i) => ({
    id: 'crs-' + String(i + 1).padStart(2, '0'),
    title: 'Dữ liệu ' + (i + 1) + (i ? '' : ' — Thực hành tổng hợp, phân tích và trình bày kết quả theo từng nhóm'),
    status: ['published', 'draft', 'hidden'][i % 3], category, instructor,
    price: 120000, created_at: date, updated_at: date, enrolled_count: i === 0 ? 3 : 0,
    lesson_count: 1, chapters: [{ id: 'ch1', title: 'Giới thiệu', lessons: [lesson] }],
  }));
  const settings = {
    order_ttl_seconds: 900, upload_max_part_bytes: 5242880, upload_max_total_bytes: 1073741824,
    ai_qa_daily_limit: 20, ai_summary_daily_limit: 5, retrieval_top_k: 5,
    retrieval_similarity_threshold: 0.7, llm_primary_model: 'model-a', llm_fallback_model: 'model-b',
  };
  const transcript = {
    transcript_id: 't1', lesson_id: lesson.id, version: 2,
    segments: [{ start: 0, end: 10, text: 'Mở bảng dữ liệu.' }, { start: 10, end: 20, text: 'Đọc hàng đầu tiên.' }],
  };
  let polls = 0;
  const get = {
    '/categories': { data: [category] }, '/instructors/options': [instructor],
    '/admin/instructors': list([instructor]), '/admin/instructors/i1': instructor,
    '/admin/users': list([student]), '/admin/users/s1': student,
    '/admin/pipeline': list([video]), '/admin/lessons/les-01/transcript': transcript,
    '/admin/settings': settings,
    '/admin/dashboard': {
      revenue: { value: 120000 }, students: { value: 1 }, ai_questions: { value: 2 },
      video_pipeline: { value: 1 }, revenue_chart: chart,
    },
    '/admin/revenue/summary': { total_revenue: 120000, monthly_revenue: 120000, successful_transactions: 1 },
    '/admin/revenue/chart': scenario === 'partial' ? [chart[0], { date: '2026-12-18' }] : chart,
    '/admin/revenue/transactions': list([{
      id: 'p1', order_code: 'P01', amount: 120000, status: 'paid', created_at: date,
      student_name: student.full_name, course_title: courses[0].title,
    }]),
    '/admin/analytics/students': { completion_rate: [{ course_title: courses[0].title, rate: 50 }] },
    '/admin/analytics/ai-questions': { total_questions: 2, daily_chart: [{ date: '2026-12-18', count: 2 }] },
    '/admin/analytics/ai-questions/top': [{ id: 'a1', question: 'Đọc bảng thế nào?', ask_count: 2, created_at: date }],
  };
  return function reply(path, query, method, body) {
    if (method === 'GET') {
      if (path === '/courses') {
        if (scenario === 'error') return { status: 500, json: {} };
        const size = Number(query.get('page_size') || 10);
        const page = Number(query.get('page') || 1);
        const rows = scenario === 'empty' ? [] : courses.filter(row =>
          (!query.has('status') || row.status === query.get('status')) &&
          row.title.includes(query.get('search') || ''));
        return { json: { ...list(rows), page, page_size: size, total_pages: Math.ceil(rows.length / size),
          data: rows.slice((page - 1) * size, page * size) } };
      }
      if (path.startsWith('/courses/')) return { json: courses.find(c => path === '/courses/' + c.id) };
      if (path === '/admin/pipeline/v1/status') {
        if (scenario === 'poll' && ++polls === 1) {
          return { json: { ...video, overall_status: 'processing',
            steps: [...video.steps.slice(0, 3), { step: 'index', status: 'processing', progress: 50 }] } };
        }
        return { json: video };
      }
      if (path === '/admin/settings' && scenario === 'denied') return { status: 403, json: {} };
      return { json: get[path] };
    }
    if (method === 'PUT' && path === '/admin/settings') {
      Object.assign(settings, body.settings);
      return { json: { updated_keys: Object.keys(body.settings), message: 'OK' } };
    }
    if (method === 'PUT' && path === '/admin/transcripts/t1') {
      transcript.segments = body.segments;
      return { json: { reindexing_triggered: true } };
    }
    if (method === 'PUT' && path.startsWith('/admin/courses/')) {
      const row = courses.find(c => path === '/admin/courses/' + c.id);
      if (scenario === 'batch-error' && row?.id === 'crs-02') return { status: 500, json: {} };
      if (row) {
        row.status = body.status;
        return { json: row };
      }
    }
    return {};
  };
};
