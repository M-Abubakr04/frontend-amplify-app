/** Current user from GET /api/user */
export interface User {
  id: number;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  email: string | null;
  emailVerifiedAt: string | null;
  verifyToken?: string | null;
  pic: string | null;
  title: string | null;
  enable: number;
  lastLogin: string | null;
  fullName: string | null;
  company_name?: string | null;
  address?: string[] | null;
  phone?: string | null;
  roles?: string | null;
  permissions?: string[] | null;
  enableStyku?: number;
  enableInbody?: number;
  enableEvolt?: number;
  [key: string]: unknown;
}

export interface UserResponse {
  success: boolean;
  data: User;
}
