export class ApiError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

const messages = {
  INVALID_INPUT: 'Check your details and try again.',
  EMAIL_TAKEN: 'An account with this email already exists. Try signing in.',
  USERNAME_TAKEN: 'This username is already taken. Choose another one.',
  INVALID_CREDENTIALS: 'The email or password is incorrect.',
};

async function request(path, expectedStatus, body, signal) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', cancel, { once: true });
  const timeout = window.setTimeout(cancel, 12000);
  try {
    const response = await fetch(path, {
      method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', cache: 'no-store', redirect: 'error',
      headers: { Accept: 'application/json', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}), signal: controller.signal,
    });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      const code = typeof data?.error?.code === 'string' ? data.error.code : 'REQUEST_FAILED';
      const fallback = response.status === 400 ? 'Check your details and try again.'
        : response.status === 409 ? 'That username or email is already in use.'
        : response.status === 401 ? 'Please sign in again.'
        : response.status === 429 ? 'Too many attempts. Please wait a little and try again.'
        : response.status === 404 ? 'Account access is not available on this server yet. Please try again after the authentication API is connected.'
        : 'We couldn’t reach TaskFlow. Please try again shortly.';
      throw new ApiError(response.status, code, messages[code] || fallback);
    }
    if (response.status !== expectedStatus) throw new ApiError(502, 'INVALID_RESPONSE', 'TaskFlow returned an unexpected response. Please try again.');
    return await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted) throw new ApiError(0, 'TIMEOUT', 'The request took too long. Please try again.');
    throw new ApiError(0, 'NETWORK_ERROR', 'Unable to connect. Check your connection and try again.');
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', cancel);
  }
}

function userResult(data) {
  const user = data?.user;
  if (!user || !['string', 'number'].includes(typeof user.id) || typeof user.username !== 'string' || typeof user.email !== 'string') {
    throw new ApiError(502, 'INVALID_RESPONSE', 'TaskFlow returned an unexpected response. Please try again.');
  }
  return { id: user.id, username: user.username, email: user.email };
}

export const api = {
  signup: async (values, signal) => userResult(await request('/api/auth/signup', 201, values, signal)),
  login: async (values, signal) => userResult(await request('/api/auth/login', 200, values, signal)),
  me: async (signal) => userResult(await request('/api/me', 200, undefined, signal)),
};

export function errorMessage(error) {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
}
