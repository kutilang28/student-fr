export interface Student {
  id: number;
  nim: string;
  name: string;
  email: string;
  major: string;
  semester: number;
  gpa: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStudentPayload {
  nim: string;
  name: string;
  email: string;
  major: string;
  semester?: number;
  gpa?: number;
}

export type UpdateStudentPayload = Partial<CreateStudentPayload>;

export interface StudentFilter {
  major?: string;
  semester?: number;
}

export interface ExtractStudentResponse {
  message: string;
  draft: {
    nim: string;
    name: string;
    email: string;
    major: string;
    semester: number;
    gpa: number;
  };
  warnings: string[];
}

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: string;
}

export interface LoginResponse {
  access_token: string;
  user: AuthUser;
}
