import { Injectable } from '@nestjs/common';
import rawData from '../assets/mockData/family-connect.json';
import {
  FamilyData,
  FamilyMember,
  FamilyPermission,
  FamilyRelationship,
  FamilyTree,
  RawFamilyData,
  RawFamilyMember
} from '../models/family-data';

interface IndexedParentChildRelationship {
  relationshipIndex: number;
  childId: number;
}

@Injectable()
export class FamilyDataService {
  private readonly raw: RawFamilyData = rawData as RawFamilyData;
  private readonly data: FamilyData;

  constructor() {
    this.data = this.mapFamilyData(this.raw);
  }

  getFamilyData(): FamilyData {
    return this.data;
  }

  getRawFamilyData(): RawFamilyData {
    return this.raw;
  }



  getMembers(): FamilyMember[] {
    return this.data.members;
  }

  getMemberById(id: number): FamilyMember | undefined {
    return this.data.members.find(member => member.id === id);
  }

  getFamilies(): FamilyTree[] {
    return this.data.families;
  }

  getFamilyById(id: string): FamilyTree | undefined {
    return this.data.families.find(family => family.familyId === id);
  }

  getRelationships(): FamilyRelationship[] {
    return this.data.relationships;
  }

  getPermissions(): FamilyPermission[] {
    return this.data.familyPermissions;
  }

  getAccessibleFamilies(userId?: number): FamilyTree[] {
    const effectiveUserId = userId ?? this.data.currentUserId;

    const accessibleIds = new Set(
      this.data.familyPermissions
        .filter(permission =>
          permission.userId === effectiveUserId && permission.canView
        )
        .map(permission => permission.familyId)
    );

    return this.data.families
      .filter(family => accessibleIds.has(family.familyId))
      .sort((a, b) => a.dropdownOrder - b.dropdownOrder);
  }

  private mapFamilyData(raw: RawFamilyData): FamilyData {
    const parentIdsByChild = new Map<number, number[]>();
    const childIdsByParent = new Map<number, number[]>();
    const spouseIdsByMember = new Map<number, number[]>();
    const relationshipsByParent =
      new Map<number, IndexedParentChildRelationship[]>();

    const append = <T>(
      map: Map<number, T[]>,
      key: number,
      values: readonly T[]
    ): void => {
      const entries = map.get(key);

      if (entries) {
        entries.push(...values);
      } else {
        map.set(key, [...values]);
      }
    };

    raw.relationships.forEach((relationship, relationshipIndex) => {
      if (relationship.type === 'ParentChild') {
        const parentIds = relationship.parentIds ?? [];

        if (relationship.childId !== undefined) {
          append(parentIdsByChild, relationship.childId, parentIds);

          for (const parentId of parentIds) {
            append(childIdsByParent, parentId, [relationship.childId]);
          }

          for (const parentId of new Set(parentIds)) {
            append(relationshipsByParent, parentId, [
              { relationshipIndex, childId: relationship.childId }
            ]);
          }
        }
      } else {
        const memberIds = relationship.memberIds ?? [];

        for (const memberId of new Set(memberIds)) {
          append(
            spouseIdsByMember,
            memberId,
            memberIds.filter(id => id !== memberId)
          );
        }
      }
    });

    const membersById = new Map<number, RawFamilyMember>();

    for (const member of raw.members) {
      if (!membersById.has(member.id)) {
        membersById.set(member.id, member);
      }
    }

    const currentParentIds = new Set(
      parentIdsByChild.get(raw.currentUserId) ?? []
    );
    const currentChildIds = new Set(
      childIdsByParent.get(raw.currentUserId) ?? []
    );
    const currentSpouseIds = new Set(
      spouseIdsByMember.get(raw.currentUserId) ?? []
    );
    const currentSiblingIds = new Set(
      this.getSiblingIds(
        raw.currentUserId,
        [...currentParentIds],
        relationshipsByParent
      )
    );

    const members: FamilyMember[] = raw.members.map(member => {
      const parentIds = parentIdsByChild.get(member.id) ?? [];
      const childrenIds = childIdsByParent.get(member.id) ?? [];
      const spouseIds = spouseIdsByMember.get(member.id) ?? [];
      const siblingIds = this.getSiblingIds(
        member.id,
        parentIds,
        relationshipsByParent
      );

      return {
        ...member,
        relation: this.getRelationLabel(
          member.id,
          raw.currentUserId,
          membersById,
          currentParentIds,
          currentChildIds,
          currentSpouseIds,
          currentSiblingIds
        ),
        parentIds: [...new Set(parentIds)],
        spouseIds: [...new Set(spouseIds)],
        siblingIds: [...new Set(siblingIds)],
        childrenIds: [...new Set(childrenIds)]
      };
    });

    const primaryFamily =
      raw.families.find(family => family.familyId === 'rao-family') ??
      raw.families[0];

    return {
      schemaVersion: raw.schemaVersion,
      asOfDate: raw.asOfDate,
      currentUserId: raw.currentUserId,

      familyId: primaryFamily?.familyId ?? '',
      familyName: primaryFamily?.familyName ?? '',
      familyDescription: primaryFamily?.description ?? '',

      statistics: {
        generations: this.calculateGenerationCount(
          primaryFamily,
          childIdsByParent
        ),
        familyBranches: primaryFamily?.branches.length ?? 0
      },

      members,
      families: raw.families,
      familyMemberships: raw.familyMemberships,
      relationships: raw.relationships,
      familyPermissions: raw.familyPermissions,
      recentActivity: []
    };
  }

  private getSiblingIds(
    memberId: number,
    parentIds: number[],
    relationshipsByParent: Map<number, IndexedParentChildRelationship[]>
  ): number[] {
    const matchingRelationships = new Map<number, number>();

    for (const parentId of parentIds) {
      for (const relationship of relationshipsByParent.get(parentId) ?? []) {
        matchingRelationships.set(
          relationship.relationshipIndex,
          relationship.childId
        );
      }
    }

    const siblingIds = new Set<number>();

    for (const [, childId] of [...matchingRelationships].sort(
      ([firstIndex], [secondIndex]) => firstIndex - secondIndex
    )) {
      if (childId !== memberId) {
        siblingIds.add(childId);
      }
    }

    return [...siblingIds];
  }

  private getRelationLabel(
    memberId: number,
    currentUserId: number,
    membersById: Map<number, RawFamilyMember>,
    currentParentIds: Set<number>,
    currentChildIds: Set<number>,
    currentSpouseIds: Set<number>,
    currentSiblingIds: Set<number>
  ): string {
    if (memberId === currentUserId) {
      return 'Me';
    }

    if (currentParentIds.has(memberId)) {
      return membersById.get(memberId)?.gender === 'Female'
        ? 'Mother'
        : 'Father';
    }

    if (currentChildIds.has(memberId)) {
      return membersById.get(memberId)?.gender === 'Female'
        ? 'Daughter'
        : 'Son';
    }

    if (currentSpouseIds.has(memberId)) {
      return 'Spouse';
    }

    if (currentSiblingIds.has(memberId)) {
      return membersById.get(memberId)?.gender === 'Female'
        ? 'Sister'
        : 'Brother';
    }

    return 'Family member';
  }

  private calculateGenerationCount(
    family: FamilyTree | undefined,
    childIdsByParent: Map<number, number[]>
  ): number {
    if (!family) {
      return 0;
    }

    const memberIds = new Set(family.memberIds);
    const generationByMember = new Map<number, number>();

    const visit = (memberId: number, generation: number): void => {
      const existing = generationByMember.get(memberId);

      if (existing !== undefined && existing <= generation) {
        return;
      }

      generationByMember.set(memberId, generation);

      for (const childId of childIdsByParent.get(memberId) ?? []) {
        if (memberIds.has(childId)) {
          visit(childId, generation + 1);
        }
      }
    };

    family.rootMemberIds.forEach(memberId => visit(memberId, 1));

    return Math.max(0, ...generationByMember.values());
  }
}
