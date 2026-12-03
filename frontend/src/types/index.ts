// Response Wrapper
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string>;
  timestamp: string;
}

// User & Auth Types
export type UserRole = 'ADMIN' | 'RESOURCE_MANAGER' | 'EMPLOYEE';

export interface User {
  id: number;
  email: string;
  fullName: string;
  phoneNumber?: string;
  role: UserRole;
  departmentId?: number;
  departmentName?: string;
  isActive: boolean;
  createdAt?: string;
}

export interface AuthTokens {
  token: string;
  refreshToken: string;
  tokenType: string;
}

export interface AuthResponse extends AuthTokens {
  user: User;
}

// Resource Types
export type ResourceCategory = 'MEETING_ROOM' | 'LAPTOP' | 'PROJECTOR' | 'VEHICLE' | 'WORKSTATION';
export type ResourceStatus = 'AVAILABLE' | 'IN_USE' | 'UNDER_MAINTENANCE' | 'DECOMMISSIONED';

export interface Resource {
  id: number;
  name: string;
  description: string;
  category: ResourceCategory;
  location: string;
  capacity: number;
  status: ResourceStatus;
  amenities?: string[];
  imageUrl?: string;
  hourlyRate?: number;
  requiresApproval: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PageResponse<T> {
  content: T[];
  pageNo: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

// Booking Types
export type BookingStatus =
  | 'PENDING_APPROVAL'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'CANCELLED'
  | 'REJECTED'
  | 'AUTO_RELEASED'
  | 'COMPLETED';

export interface Booking {
  id: number;
  bookingReference: string;
  userId: number;
  userName: string;
  userEmail: string;
  resourceId: number;
  resourceName: string;
  resourceCategory: ResourceCategory;
  resourceLocation: string;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  purpose: string;
  isRecurring: boolean;
  recurringGroupId?: string;
  checkedInAt?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Maintenance {
  id: number;
  resource: Resource;
  startTime: string;
  endTime: string;
  reason: string;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  createdBy?: User;
  createdAt: string;
}

export interface SystemStatsSummary {
  totalResources: number;
  activeBookings: number;
  pendingApprovals: number;
  totalUsers: number;
  utilizationRate: number;
  bookingsByCategory: Record<string, number>;
}
