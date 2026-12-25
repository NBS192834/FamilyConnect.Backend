export type MemberStatus = 'Active' | 'Pending' | 'Deceased' | 'Divorced';
export type MarriageStatus = 'Active' | 'Divorced' | 'Widowed';
export type PermissionRole = 'Owner' | 'Admin' | 'Member' | 'Viewer' | 'None';

export interface FamilyMember {
  id: number;
  name: string;
  email: string;
  phone: string;
  relation: string;
  status: MemberStatus;
  gender: string;
  dateOfBirth: string;
  joinedAt: string;
  address: string;
  initials: string;
  bio: string;
  privacy: string;
  occupation: string;
  deathDate: string | null;
  parentIds: number[];
  spouseIds: number[];
  siblingIds: number[];
  childrenIds: number[];
}

export interface RawFamilyMember {
  id: number;
  name: string;
  email: string;
  phone: string;
  gender: string;
  dateOfBirth: string;
  joinedAt: string;
  address: string;
  initials: string;
  bio: string;
  privacy: string;
  occupation: string;
  status: MemberStatus;
  deathDate: string | null;
}

export interface FamilyBranch {
  branchId: string;
  name: string;
  parentBranchId: string | null;
  rootMemberIds: number[];
  color: string;
}

export interface FamilyTree {
  familyId: string;
  familyName: string;
  description: string;
  rootMemberIds: number[];
  memberIds: number[];
  parentFamilyId: string | null;
  dropdownOrder: number;
  branches: FamilyBranch[];
}

export interface FamilyMembership {
  familyId: string;
  memberId: number;
  branchId: string;
  membershipType: string;
}

export interface FamilyRelationship {
  relationshipId: string;
  type: 'Marriage' | 'ParentChild';
  memberIds?: number[];
  parentIds?: number[];
  childId?: number;
  marriageDate?: string;
  endDate?: string | null;
  divorceDate?: string;
  status?: MarriageStatus;
  endReason?: string;
}

export interface FamilyPermission {
  familyId: string;
  userId: number;
  role: PermissionRole;
  canView: boolean;
  canEdit: boolean;
  canManageMembers: boolean;
  canManagePermissions: boolean;
}

export interface FamilyActivity {
  id: number;
  memberId: number;
  action: string;
  time: string;
}

export interface FamilyData {
  schemaVersion: number;
  asOfDate: string;
  currentUserId: number;
  familyId: string;
  familyName: string;
  familyDescription: string;
  statistics: {
    generations: number;
    familyBranches: number;
  };
  members: FamilyMember[];
  families: FamilyTree[];
  familyMemberships: FamilyMembership[];
  relationships: FamilyRelationship[];
  familyPermissions: FamilyPermission[];
  recentActivity: FamilyActivity[];
}

export interface RawFamilyData {
  schemaVersion: number;
  asOfDate: string;
  currentUserId: number;
  members: RawFamilyMember[];
  families: FamilyTree[];
  familyMemberships: FamilyMembership[];
  relationships: FamilyRelationship[];
  familyPermissions: FamilyPermission[];
  marriageStatusOptions: string[];
  memberStatusOptions: string[];
  permissionRoleOptions: string[];
}
