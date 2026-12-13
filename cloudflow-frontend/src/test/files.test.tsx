import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import { clearAccessToken } from "@/api/tokenStore";
import { ToastContainer } from "@/components/common";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { resetEscalationMocks } from "@/mocks/escalationMock";
import { resetFileMocks } from "@/mocks/fileMock";
import { resetIncidentMocks } from "@/mocks/incidentMock";
import { resetNotificationMocks } from "@/mocks/notificationMock";
import { resetOrganizationMocks } from "@/mocks/organizationMock";
import { resetProjectMocks } from "@/mocks/projectMock";
import { resetSlaMocks } from "@/mocks/slaMock";
import { resetTaskMocks } from "@/mocks/taskMock";
import { resetTeamMocks } from "@/mocks/teamMock";
import { resetUserMocks } from "@/mocks/userMock";
import { resetWorkflowMocks } from "@/mocks/workflowMock";
import {
  fileUpdateSchema,
  inferFileCategory,
  MAX_FILE_SIZE_BYTES,
  validateLocalFileForUpload,
} from "@/schemas/file.schema";
import { authService } from "@/services/auth.service";
import { fileService } from "@/services/file.service";
import type { AuthUser } from "@/types/auth.types";
import { ROLES, type UserRole } from "@/types/roles";

interface RenderFileAppOptions {
  path: string;
  role?: UserRole;
  userId?: number;
  organizationId?: number | null;
  fullName?: string;
  email?: string;
}

function renderFileApp({
  path,
  role = ROLES.ORG_ADMIN,
  userId = 1,
  organizationId = 1,
  fullName = "Aarav Mehta",
  email = "aarav.mehta@acmecloud.io",
}: RenderFileAppOptions) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });

  const user: AuthUser = {
    id: userId,
    full_name: fullName,
    email,
    role,
    organization_id: organizationId,
    organization_name:
      organizationId === 1
        ? "Acme Cloud Corp"
        : organizationId === 2
          ? "Northstar Systems"
          : "CloudFlow Platform",
    is_active: true,
    is_verified: true,
  };

  vi.spyOn(authService, "refreshSession").mockResolvedValue({
    access_token: "task13-test-token",
    token_type: "bearer",
    expires_in: 900,
    user,
  });
  vi.spyOn(authService, "getCurrentUser").mockResolvedValue(user);

  const utils = render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={[path]}>
              <App />
              <ToastContainer />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );

  return { ...utils, queryClient };
}

describe("CloudFlow Task 13 – File & Attachment Management", () => {
  beforeEach(() => {
    cleanup();
    vi.restoreAllMocks();
    clearAccessToken();
    resetOrganizationMocks();
    resetUserMocks();
    resetTeamMocks();
    resetProjectMocks();
    resetTaskMocks();
    resetWorkflowMocks();
    resetIncidentMocks();
    resetEscalationMocks();
    resetSlaMocks();
    resetNotificationMocks();
    resetFileMocks();
  });

  it("validates file types, size limits, category inference, and metadata schemas", () => {
    expect(
      validateLocalFileForUpload({
        name: "architecture.pdf",
        size: 1024,
        type: "application/pdf",
      })
    ).toEqual({ valid: true });

    expect(
      validateLocalFileForUpload({
        name: "empty.txt",
        size: 0,
        type: "text/plain",
      })
    ).toMatchObject({ valid: false });

    expect(
      validateLocalFileForUpload({
        name: "huge.zip",
        size: MAX_FILE_SIZE_BYTES + 1,
        type: "application/zip",
      })
    ).toMatchObject({ valid: false });

    expect(
      validateLocalFileForUpload({
        name: "malware.exe",
        size: 2048,
        type: "application/x-msdownload",
      })
    ).toMatchObject({ valid: false });

    expect(inferFileCategory("xlsx", "")).toBe("SPREADSHEET");
    expect(inferFileCategory("png", "image/png")).toBe("IMAGE");
    expect(inferFileCategory("pptx", "")).toBe("PRESENTATION");
    expect(inferFileCategory("zip", "application/zip")).toBe("ARCHIVE");

    const invalidMeta = fileUpdateSchema.safeParse({
      displayName: "A",
      description: "",
      category: "DOCUMENT",
      visibility: "ORGANIZATION",
    });
    expect(invalidMeta.success).toBe(false);
  });

  it("lists, searches, filters, sorts, paginates, and switches grid/table views on FilesPage", async () => {
    renderFileApp({
      path: "/files",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /files & attachments/i,
      })
    ).toBeInTheDocument();

    // Seeded Org 1 files visible; Org 2 files isolated
    expect(
      await screen.findByText(/rds read-replica lag trace snapshot/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/northstar edge collector pipeline spec/i)
    ).not.toBeInTheDocument();

    // Filter by Category = SPREADSHEET
    fireEvent.change(screen.getByLabelText(/filter files by category/i), {
      target: { value: "SPREADSHEET" },
    });
    expect(
      await screen.findByText(/acme cloud q3 sla targets matrix/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/rds read-replica lag trace snapshot/i)
    ).not.toBeInTheDocument();

    // Reset filter & test Search
    fireEvent.change(screen.getByLabelText(/filter files by category/i), {
      target: { value: "all" },
    });
    fireEvent.change(screen.getByLabelText(/search files/i), {
      target: { value: "SOC2" },
    });
    expect(
      await screen.findByText(/soc2 fy25 compliance evidence bundle/i)
    ).toBeInTheDocument();

    // Clear search, switch to Grid view, and test Pagination (17 Org 1 files at pageSize=6)
    fireEvent.change(screen.getByLabelText(/search files/i), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: /grid view/i }));
    const nextBtn = await screen.findByRole("button", { name: /^next$/i });
    fireEvent.click(nextBtn);
    expect(
      await screen.findByRole("button", { name: "2", current: "page" })
    ).toBeInTheDocument();

    // Expand storage breakdown metrics
    fireEvent.click(
      screen.getByRole("button", { name: /storage breakdown/i })
    );
    expect(
      await screen.findByText(/storage by category/i)
    ).toBeInTheDocument();
  });

  it("supports file upload queue validation, failure/retry, removal, simulated upload, and cache invalidation", async () => {
    const { queryClient } = renderFileApp({
      path: "/files/upload",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    expect(
      await screen.findByRole("heading", { level: 1, name: /upload files/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/simulated storage mode/i)).toBeInTheDocument();

    const fileInput = screen.getByLabelText(/select files to upload/i);
    const badFile = new File(["bad"], "script.exe", {
      type: "application/x-msdownload",
    });
    const retryFile = new File(["payload"], "simulate-fail.txt", {
      type: "text/plain",
    });
    const goodFile = new File(["pdf-bytes"], "disaster-recovery-plan.pdf", {
      type: "application/pdf",
    });

    fireEvent.change(fileInput, {
      target: { files: [badFile, retryFile, goodFile] },
    });

    expect(
      await screen.findByText(/unsupported file type/i)
    ).toBeInTheDocument();

    // Remove the invalid file from queue
    fireEvent.click(
      screen.getByRole("button", { name: /remove script\.exe from queue/i })
    );
    expect(screen.queryByText(/script\.exe/i)).not.toBeInTheDocument();

    // Run simulated upload (retryFile triggers simulated failure, goodFile succeeds)
    fireEvent.click(screen.getByRole("button", { name: /simulate upload/i }));

    expect(
      await screen.findByText(/simulated local upload error/i)
    ).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["files"] });

    // Remove failed file or verify Retry resets state back to QUEUED
    fireEvent.click(screen.getByRole("button", { name: /^retry$/i }));
    expect(
      await screen.findByText(/simulate-fail\.txt/i)
    ).toBeInTheDocument();
  });

  it("supports FileDetailsPage preview-unavailable state, rename, visibility update, and deletion", async () => {
    const { queryClient } = renderFileApp({
      path: "/files/file-1",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /core api gateway v3 architecture spec/i,
      })
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/preview unavailable \(mock record\)/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/mock:\/\/org-1\/projects\/1\//i)
    ).toBeInTheDocument();

    const nameInput = await screen.findByLabelText(/display name/i);
    await waitFor(() => {
      expect((nameInput as HTMLInputElement).value).toMatch(
        /core api gateway v3 architecture spec/i
      );
    });
    fireEvent.change(nameInput, {
      target: { value: "Core API Gateway v3 Final Architecture" },
    });
    fireEvent.change(screen.getByLabelText(/^visibility/i), {
      target: { value: "ORGANIZATION" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save metadata/i }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /core api gateway v3 final architecture/i,
      })
    ).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["files"] });

    // Delete file with ConfirmDialog
    fireEvent.click(screen.getByRole("button", { name: /delete file/i }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /^delete file$/i })
    );

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /files & attachments/i,
      })
    ).toBeInTheDocument();
  });

  it("enforces organization isolation, private visibility, related entity validation, and RBAC", async () => {
    const org1Admin = { role: ROLES.ORG_ADMIN, userId: 1, organizationId: 1 };
    const empRiya = { role: ROLES.EMPLOYEE, userId: 4, organizationId: 1 };
    const empVikram = { role: ROLES.EMPLOYEE, userId: 6, organizationId: 1 };
    const superAdmin = {
      role: ROLES.SUPER_ADMIN,
      userId: 100,
      organizationId: null,
    };

    // 1. Cross-org file read denied
    await expect(
      fileService.getFileById("file-18", org1Admin)
    ).rejects.toMatchObject({ statusCode: 404, code: "FILE_NOT_FOUND" });

    // 2. Private file isolation between employees (Vikram owns file-12, Riya cannot read/edit/delete)
    await expect(
      fileService.getFileById("file-12", empRiya)
    ).rejects.toMatchObject({ statusCode: 404, code: "FILE_NOT_FOUND" });
    await expect(
      fileService.getFileById("file-12", empVikram)
    ).resolves.toMatchObject({ id: "file-12" });

    // 3. Employee cannot edit/delete Priya's (user 2) project spec file-1
    await expect(
      fileService.renameFile("file-1", "Unauthorized Rename", empRiya)
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN" });
    await expect(
      fileService.deleteFile("file-1", empRiya)
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN" });

    // 4. Reject attaching file to a cross-org project (#7 belongs to Org 2)
    await expect(
      fileService.uploadFileMetadata(
        {
          originalFilename: "cross-org.pdf",
          displayName: "Cross Org Probe",
          mimeType: "application/pdf",
          extension: "pdf",
          sizeBytes: 1200,
          category: "DOCUMENT",
          description: "Invalid cross-org link",
          visibility: "PROJECT",
          relatedEntityType: "PROJECT",
          relatedEntityId: 7,
        },
        org1Admin
      )
    ).rejects.toMatchObject({ statusCode: 400, code: "CROSS_ORG_ENTITY" });

    // 5. SUPER_ADMIN has platform read visibility across orgs, but cannot upload/mutate
    const platformList = await fileService.listFiles({ pageSize: 50 }, superAdmin);
    expect(platformList.total).toBe(22);
    const metrics = await fileService.getStorageMetrics(superAdmin);
    expect(metrics.byOrganization).toHaveLength(2);
    await expect(
      fileService.deleteFile("file-1", superAdmin)
    ).rejects.toMatchObject({ statusCode: 403 });

    // Route guard: SUPER_ADMIN blocked on /files/upload
    renderFileApp({
      path: "/files/upload",
      role: ROLES.SUPER_ADMIN,
      userId: 100,
      organizationId: null,
      fullName: "Platform Super Admin",
      email: "root@cloudflow.io",
    });
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /you do not have permission to view this page/i,
      })
    ).toBeInTheDocument();
  });

  it("integrates EntityAttachmentsSection into Project, Task, and Incident details pages", async () => {
    // 1. Project details -> Attachments tab
    renderFileApp({ path: "/projects/1" });
    fireEvent.click(await screen.findByRole("tab", { name: /attachments/i }));
    expect(
      await screen.findByText(/core api gateway v3 architecture spec/i)
    ).toBeInTheDocument();

    cleanup();

    // 2. Task details -> Attachments tab
    renderFileApp({ path: "/tasks/1" });
    fireEvent.click(await screen.findByRole("tab", { name: /attachments/i }));
    expect(
      await screen.findByText(/rds iam token rotation sequence diagram/i)
    ).toBeInTheDocument();

    cleanup();

    // 3. Incident details -> Attachments panel on Overview
    renderFileApp({ path: "/incidents/1" });
    expect(
      await screen.findByText(/rds read-replica lag trace snapshot/i)
    ).toBeInTheDocument();
  });
});
