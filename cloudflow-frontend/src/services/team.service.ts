import { apiClient, parseApiError } from "@/api/client";
import {
  mockAssignTeamMembers,
  mockCreateTeam,
  mockGetTeamById,
  mockListTeams,
  mockRemoveTeamMember,
  mockUpdateTeam,
} from "@/mocks/teamMock";
import type { UserActorContext } from "@/mocks/userMock";
import type { APIResponse } from "@/types/api";
import type { PaginatedResult } from "@/types/organization.types";
import type {
  CreateTeamPayload,
  Team,
  TeamListParams,
  UpdateTeamPayload,
} from "@/types/team.types";

export const TEAM_DATA_MODE: "mock" | "api" = "mock";

export const TEAM_ENDPOINTS = {
  list: "/teams",
  detail: (id: number) => `/teams/${id}`,
  members: (id: number) => `/teams/${id}/members`,
  member: (teamId: number, userId: number) =>
    `/teams/${teamId}/members/${userId}`,
} as const;

export const teamService = {
  async listTeams(
    params: TeamListParams,
    actor: UserActorContext
  ): Promise<PaginatedResult<Team>> {
    if (TEAM_DATA_MODE === "mock") {
      return mockListTeams(params, actor);
    }

    try {
      const response = await apiClient.get<APIResponse<PaginatedResult<Team>>>(
        TEAM_ENDPOINTS.list,
        { params }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getTeam(id: number, actor: UserActorContext): Promise<Team> {
    if (TEAM_DATA_MODE === "mock") {
      return mockGetTeamById(id, actor);
    }

    try {
      const response = await apiClient.get<APIResponse<Team>>(
        TEAM_ENDPOINTS.detail(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async createTeam(
    payload: CreateTeamPayload,
    actor: UserActorContext
  ): Promise<Team> {
    if (TEAM_DATA_MODE === "mock") {
      return mockCreateTeam(payload, actor);
    }

    try {
      const response = await apiClient.post<APIResponse<Team>>(
        TEAM_ENDPOINTS.list,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateTeam(
    id: number,
    payload: UpdateTeamPayload,
    actor: UserActorContext
  ): Promise<Team> {
    if (TEAM_DATA_MODE === "mock") {
      return mockUpdateTeam(id, payload, actor);
    }

    try {
      const response = await apiClient.patch<APIResponse<Team>>(
        TEAM_ENDPOINTS.detail(id),
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async assignMembers(
    teamId: number,
    memberIds: number[],
    actor: UserActorContext
  ): Promise<Team> {
    if (TEAM_DATA_MODE === "mock") {
      return mockAssignTeamMembers(teamId, memberIds, actor);
    }

    try {
      const response = await apiClient.put<APIResponse<Team>>(
        TEAM_ENDPOINTS.members(teamId),
        { member_ids: memberIds }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async removeMember(
    teamId: number,
    userId: number,
    actor: UserActorContext
  ): Promise<Team> {
    if (TEAM_DATA_MODE === "mock") {
      return mockRemoveTeamMember(teamId, userId, actor);
    }

    try {
      const response = await apiClient.delete<APIResponse<Team>>(
        TEAM_ENDPOINTS.member(teamId, userId)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async deleteTeam(id: number, actor: UserActorContext): Promise<void> {
    if (TEAM_DATA_MODE === "mock") {
      mockGetTeamById(id, actor);
      return;
    }

    try {
      await apiClient.delete(TEAM_ENDPOINTS.detail(id));
    } catch (error) {
      throw parseApiError(error);
    }
  },
};
