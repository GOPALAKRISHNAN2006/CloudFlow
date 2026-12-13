import { apiClient, parseApiError } from "@/api/client";
import { getMockTeamNameById } from "@/mocks/teamMock";
import {
  mockGetUserById,
  mockInviteUser,
  mockListUsers,
  mockUpdateUser,
  mockUpdateUserStatus,
  type UserActorContext,
} from "@/mocks/userMock";
import type { APIResponse } from "@/types/api";
import type { PaginatedResult } from "@/types/organization.types";
import type {
  AccountStatus,
  InviteUserPayload,
  ManagedUser,
  UpdateUserPayload,
  UserListParams,
} from "@/types/user.types";

export const USER_DATA_MODE: "mock" | "api" = "mock";

export const USER_ENDPOINTS = {
  list: "/users",
  invite: "/users/invite",
  detail: (id: number) => `/users/${id}`,
  status: (id: number) => `/users/${id}/status`,
} as const;

export const userService = {
  async listUsers(
    params: UserListParams,
    actor: UserActorContext
  ): Promise<PaginatedResult<ManagedUser>> {
    if (USER_DATA_MODE === "mock") {
      return mockListUsers(params, actor, getMockTeamNameById);
    }

    try {
      const response = await apiClient.get<
        APIResponse<PaginatedResult<ManagedUser>>
      >(USER_ENDPOINTS.list, { params });
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getUser(id: number, actor: UserActorContext): Promise<ManagedUser> {
    if (USER_DATA_MODE === "mock") {
      return mockGetUserById(id, actor, getMockTeamNameById);
    }

    try {
      const response = await apiClient.get<APIResponse<ManagedUser>>(
        USER_ENDPOINTS.detail(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async inviteUser(
    payload: InviteUserPayload,
    actor: UserActorContext
  ): Promise<ManagedUser> {
    if (USER_DATA_MODE === "mock") {
      return mockInviteUser(payload, actor, getMockTeamNameById);
    }

    try {
      const response = await apiClient.post<APIResponse<ManagedUser>>(
        USER_ENDPOINTS.invite,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateUser(
    id: number,
    payload: UpdateUserPayload,
    actor: UserActorContext
  ): Promise<ManagedUser> {
    if (USER_DATA_MODE === "mock") {
      return mockUpdateUser(id, payload, actor, getMockTeamNameById);
    }

    try {
      const response = await apiClient.patch<APIResponse<ManagedUser>>(
        USER_ENDPOINTS.detail(id),
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateUserStatus(
    id: number,
    accountStatus: AccountStatus,
    actor: UserActorContext
  ): Promise<ManagedUser> {
    if (USER_DATA_MODE === "mock") {
      return mockUpdateUserStatus(id, accountStatus, actor);
    }

    try {
      const response = await apiClient.patch<APIResponse<ManagedUser>>(
        USER_ENDPOINTS.status(id),
        { account_status: accountStatus }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async deleteUser(id: number, actor: UserActorContext): Promise<void> {
    if (USER_DATA_MODE === "mock") {
      mockUpdateUserStatus(id, "Inactive", actor);
      return;
    }

    try {
      await apiClient.delete(USER_ENDPOINTS.detail(id));
    } catch (error) {
      throw parseApiError(error);
    }
  },
};
