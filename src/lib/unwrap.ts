export function unwrapBody<T>(body: unknown, requiredKey: string): T {
  if (
    body &&
    typeof body === 'object' &&
    !Array.isArray(body) &&
    !(requiredKey in body) &&
    'data' in body
  ) {
    return (body as { data: T }).data;
  }
  return body as T;
}
