import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { FamilyDataService } from "./family-data.service";
import rawFixture from "../assets/mockData/family-connect.json";
import { FamilyData, RawFamilyData } from "../models/family-data";

describe("FamilyDataService", () => {
  let service: FamilyDataService;

  const mapRawData = (raw: RawFamilyData): FamilyData => {
    const instance = new FamilyDataService();

    return (
      instance as unknown as {
        mapFamilyData: (data: RawFamilyData) => FamilyData;
      }
    ).mapFamilyData(raw);
  };

  const fixture = (): RawFamilyData =>
    JSON.parse(JSON.stringify(rawFixture)) as RawFamilyData;

  beforeEach(() => {
    service = new FamilyDataService();
  });

  describe("getFamilyData", () => {
    it("returns the complete transformed family data", () => {
      const result = service.getFamilyData();

      expect(result.schemaVersion).toBe(2);
      expect(result.currentUserId).toBe(7);
      expect(result.members).toHaveLength(18);
      expect(result.families).toHaveLength(3);
      expect(result.relationships).toHaveLength(17);
      expect(result.familyId).toBe("rao-family");
      expect(result.familyName).toBe("Rao Family");
      expect(result.recentActivity).toEqual([]);
    });

    it("calculates the generation count and branch count", () => {
      expect(service.getFamilyData().statistics).toEqual({
        generations: 3,
        familyBranches: 4,
      });
    });

    it("derives parent, child, spouse and sibling relationships", () => {
      const members = service.getMembers();

      const dev = members.find((member) => member.id === 7)!;
      const raghav = members.find((member) => member.id === 1)!;
      const priya = members.find((member) => member.id === 8)!;
      const aarav = members.find((member) => member.id === 9)!;

      expect(dev.parentIds).toEqual([1, 2]);
      expect(dev.spouseIds).toEqual([8]);
      expect(dev.siblingIds).toEqual([3, 11]);
      expect(dev.childrenIds).toEqual([9, 10]);

      expect(raghav.childrenIds).toEqual([3, 7, 11]);
      expect(priya.parentIds).toEqual([16, 17]);
      expect(aarav.parentIds).toEqual([7, 8]);
    });

    it("assigns the correct relationship labels relative to the current user", () => {
      const members = service.getMembers();

      const relationById = (id: number) =>
        members.find((member) => member.id === id)?.relation;

      expect(relationById(7)).toBe("Me");
      expect(relationById(1)).toBe("Father");
      expect(relationById(2)).toBe("Mother");
      expect(relationById(8)).toBe("Spouse");
      expect(relationById(9)).toBe("Son");
      expect(relationById(10)).toBe("Daughter");
      expect(relationById(3)).toBe("Sister");
      expect(relationById(11)).toBe("Brother");
      expect(relationById(4)).toBe("Family member");
    });
  });

  describe("member methods", () => {
    it("returns all members", () => {
      expect(service.getMembers()).toHaveLength(18);
    });

    it("returns a member by numeric ID", () => {
      expect(service.getMemberById(7)?.name).toBe("Dev Rao");
    });

    it("returns undefined for an unknown member ID", () => {
      expect(service.getMemberById(999)).toBeUndefined();
    });
  });

  describe("family methods", () => {
    it("returns all families", () => {
      expect(service.getFamilies()).toHaveLength(3);
    });

    it("returns a family by ID", () => {
      expect(service.getFamilyById("rao-family")?.familyName).toBe(
        "Rao Family",
      );
    });

    it("returns undefined for an unknown family ID", () => {
      expect(service.getFamilyById("unknown")).toBeUndefined();
    });

    it("returns accessible families sorted by dropdown order", () => {
      const families = service.getAccessibleFamilies();

      expect(families.map((family) => family.familyId)).toEqual(["rao-family"]);
    });

    it("uses a supplied user ID when filtering accessible families", () => {
      expect(service.getAccessibleFamilies(999)).toEqual([]);
    });
  });

  describe("relationship and permission methods", () => {
    it("returns all relationships", () => {
      expect(service.getRelationships()).toHaveLength(17);
    });

    it("returns all permissions", () => {
      expect(service.getPermissions()).toHaveLength(3);
    });
  });

  describe("mapFamilyData edge cases", () => {
    it("handles an empty family list", () => {
      const raw = fixture();
      raw.families = [];

      const result = mapRawData(raw);

      expect(result.familyId).toBe("");
      expect(result.familyName).toBe("");
      expect(result.familyDescription).toBe("");
      expect(result.statistics.generations).toBe(0);
      expect(result.statistics.familyBranches).toBe(0);
    });

    it("uses the first family when Rao family is absent", () => {
      const raw = fixture();
      raw.families = raw.families.filter(
        (family) => family.familyId !== "rao-family",
      );

      const result = mapRawData(raw);

      expect(result.familyId).toBe("iyer-family");
      expect(result.familyName).toBe("Iyer Family");
    });

    it("handles an empty family list and empty members", () => {
      const raw = fixture();
      raw.families = [];
      raw.members = [];
      raw.relationships = [];

      const result = mapRawData(raw);

      expect(result.members).toEqual([]);
      expect(result.statistics.generations).toBe(0);
    });

    it("handles missing parent and child relationship arrays", () => {
      const raw = fixture();

      raw.relationships = [
        {
          relationshipId: "empty-parent-child",
          type: "ParentChild",
        },
        {
          relationshipId: "empty-marriage",
          type: "Marriage",
        },
      ];

      const result = mapRawData(raw);

      expect(result.members).toHaveLength(18);
      expect(result.members[0].parentIds).toEqual([]);
      expect(result.members[0].spouseIds).toEqual([]);
    });

    it("handles a parent-child relationship without a child ID", () => {
      const raw = fixture();

      raw.relationships = [
        {
          relationshipId: "missing-child",
          type: "ParentChild",
          parentIds: [1, 2],
        },
      ];

      const result = mapRawData(raw);

      expect(result.members[0].childrenIds).toEqual([]);
    });

    it("deduplicates repeated parent, spouse and child IDs", () => {
      const raw = fixture();

      raw.relationships = [
        {
          relationshipId: "duplicate-parent",
          type: "ParentChild",
          parentIds: [1, 1, 2],
          childId: 7,
        },
        {
          relationshipId: "duplicate-spouse",
          type: "Marriage",
          memberIds: [7, 8, 8],
        },
      ];

      const result = mapRawData(raw);
      const dev = result.members.find((member) => member.id === 7)!;

      expect(dev.parentIds).toEqual([1, 2]);
      expect(dev.spouseIds).toEqual([8]);
    });

    it("does not add duplicate member IDs to the member lookup map", () => {
      const raw = fixture();
      raw.members.push({ ...raw.members[0], name: "Duplicate Raghav" });

      const result = mapRawData(raw);

      expect(result.members).toHaveLength(19);
      expect(result.members[0].relation).toBe("Father");
    });

    it("handles unknown parents when deriving sibling relationships", () => {
      const raw = fixture();

      raw.relationships = [
        {
          relationshipId: "unknown-parent",
          type: "ParentChild",
          parentIds: [999],
          childId: 7,
        },
      ];

      const result = mapRawData(raw);
      const dev = result.members.find((member) => member.id === 7)!;

      expect(dev.siblingIds).toEqual([]);
    });

    it("does not include a child outside the selected family in generation count", () => {
      const raw = fixture();

      raw.relationships.push({
        relationshipId: "outside-family",
        type: "ParentChild",
        parentIds: [1],
        childId: 999,
      });

      const result = mapRawData(raw);

      expect(result.statistics.generations).toBe(3);
    });

    it("handles families without root members", () => {
      const raw = fixture();
      raw.families[0].rootMemberIds = [];

      const result = mapRawData(raw);

      expect(result.statistics.generations).toBe(0);
    });

    it("handles duplicate and cyclic generation paths without infinite recursion", () => {
      const raw = fixture();

      raw.relationships.push({
        relationshipId: "cycle",
        type: "ParentChild",
        parentIds: [9],
        childId: 7,
      });

      const result = mapRawData(raw);

      expect(result.statistics.generations).toBeGreaterThan(0);
    });

    it("uses the first family when no Rao family exists and calculates its branches", () => {
      const raw = fixture();
      raw.families = [
        {
          ...raw.families[1],
          rootMemberIds: [3],
          memberIds: [3, 5, 6],
          branches: [],
        },
      ];

      const result = mapRawData(raw);

      expect(result.familyId).toBe("iyer-family");
      expect(result.statistics.familyBranches).toBe(0);
      expect(result.statistics.generations).toBe(2);
    });

    it("handles members with no matching relationships", () => {
      const raw = fixture();
      raw.currentUserId = 999;
      raw.relationships = [];

      const result = mapRawData(raw);

      expect(
        result.members.every((member) => member.relation === "Family member"),
      ).toBe(true);
    });

    it("labels a female child as Daughter and a female sibling as Sister", () => {
      const raw = fixture();
      raw.currentUserId = 7;

      const result = mapRawData(raw);

      expect(result.members.find((member) => member.id === 10)?.relation).toBe(
        "Daughter",
      );
      expect(result.members.find((member) => member.id === 3)?.relation).toBe(
        "Sister",
      );
    });

    it("labels a male parent as Father and a male child as Son", () => {
      const raw = fixture();
      raw.currentUserId = 7;

      const result = mapRawData(raw);

      expect(result.members.find((member) => member.id === 1)?.relation).toBe(
        "Father",
      );
      expect(result.members.find((member) => member.id === 9)?.relation).toBe(
        "Son",
      );
    });

    it("handles marriage relationships with no member IDs", () => {
      const raw = fixture();

      raw.relationships = [
        {
          relationshipId: "empty-marriage",
          type: "Marriage",
        },
      ];

      const result = mapRawData(raw);

      expect(
        result.members.every((member) => member.spouseIds.length === 0),
      ).toBe(true);
    });

    it("returns generation zero when the selected family has no reachable members", () => {
      const raw = fixture();
      raw.families[0].rootMemberIds = [];
      raw.families[0].memberIds = [];

      const result = mapRawData(raw);

      expect(result.statistics.generations).toBe(0);
    });
  });

  describe("additional coverage paths", () => {
    it("sorts multiple accessible families by dropdown order", () => {
      const data = service.getFamilyData();

      const firstFamily = data.families[0];
      const secondFamily = data.families[1];

      firstFamily.dropdownOrder = 20;
      secondFamily.dropdownOrder = 5;

      const existingPermission = data.familyPermissions[0];

      data.familyPermissions.push({
        ...existingPermission,
        familyId: firstFamily.familyId,
        userId: data.currentUserId,
        canView: true,
      });

      data.familyPermissions.push({
        ...existingPermission,
        familyId: secondFamily.familyId,
        userId: data.currentUserId,
        canView: true,
      });

      const result = service.getAccessibleFamilies();

      expect(result.length).toBeGreaterThanOrEqual(2);
      expect(result[0].dropdownOrder).toBeLessThanOrEqual(
        result[1].dropdownOrder,
      );
    });

    it("handles a parent with no indexed relationships when finding siblings", () => {
      const instance = service as unknown as {
        getSiblingIds: (
          currentUserId: number,
          parentIds: number[],
          relationshipsByParent: Map<
            number,
            Array<{ relationshipIndex: number; childId: number }>
          >,
        ) => number[];
      };

      const result = instance.getSiblingIds(7, [999], new Map());

      expect(result).toEqual([]);
    });
  });
});
