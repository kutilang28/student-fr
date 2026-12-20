import type {
  AuthUser,
  CreateStudentPayload,
  ExtractStudentResponse,
  LoginResponse,
  Student,
  StudentFilter,
  UpdateStudentPayload,
} from '../types/student';

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ||
  'http://localhost:3000';

const DEFAULT_API_KEY =
  (import.meta.env.VITE_APP_API_KEY as string | undefined) ||
  'rahasia-kampus-2026';

const TOKEN_STORAGE_KEY = 'studenthub_jwt_token';
const USER_STORAGE_KEY = 'studenthub_user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function saveAuthSession(token: string, user: AuthUser): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearAuthSession(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

export class ApiError extends Error {
  statusCode: number;
  messages: string[];

  constructor(statusCode: number, messages: string[]) {
    super(messages.join(', '));
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.messages = messages;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let messages = [`Request failed with status ${response.status}`];
    try {
      const body = (await response.json()) as {
        message?: string | string[];
      };
      if (Array.isArray(body.message)) {
        messages = body.message;
      } else if (typeof body.message === 'string') {
        messages = [body.message];
      }
    } catch {
      // Ignore JSON parse failure and keep fallback status message.
    }
    throw new ApiError(response.status, messages);
  }

  return (await response.json()) as T;
}

export function login(email: string, password: string): Promise<LoginResponse> {
  return request<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function getStudents(filters?: StudentFilter): Promise<Student[]> {
  const params = new URLSearchParams();
  if (filters?.major?.trim()) {
    params.set('major', filters.major.trim());
  }
  if (filters?.semester !== undefined && filters.semester > 0) {
    params.set('semester', String(filters.semester));
  }
  const query = params.toString();
  return request<Student[]>(`/students${query ? `?${query}` : ''}`);
}

export function getStudent(id: number): Promise<Student> {
  return request<Student>(`/students/${id}`);
}

export function createStudent(payload: CreateStudentPayload): Promise<Student> {
  return request<Student>('/students', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateStudent(
  id: number,
  payload: UpdateStudentPayload,
): Promise<Student> {
  return request<Student>(`/students/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteStudent(id: number): Promise<Student> {
  return request<Student>(`/students/${id}`, {
    method: 'DELETE',
  });
}

export function extractStudentWithAi(
  rawText: string,
  apiKey: string = DEFAULT_API_KEY,
): Promise<ExtractStudentResponse> {
  return request<ExtractStudentResponse>('/ai/extract-student', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
    },
    body: JSON.stringify({ rawText }),
  });
}
