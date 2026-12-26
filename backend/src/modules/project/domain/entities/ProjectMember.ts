import type { UserRole } from '@/modules/user/domain/entities/User';

export interface ProjectMember {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  joinedAt: Date;
}
