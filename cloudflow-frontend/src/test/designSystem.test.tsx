import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import { clearAccessToken } from "@/api/tokenStore";
import {
  Button,
  ConfirmDialog,
  Input,
  Pagination,
  Table,
  ToastContainer,
} from "@/components/common";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { authService } from "@/services/auth.service";

function renderWithProviders(initialPath = "/dashboard") {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={[initialPath]}>
              <App />
              <ToastContainer />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe("CloudFlow Task 2 – Design System & Layout", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");

    const demoUser = {
      id: 1,
      full_name: "Aarav Mehta",
      email: "aarav.mehta@acmecloud.io",
      role: "SUPER_ADMIN",
      organization_id: 1,
      organization_name: "Acme Cloud Corp",
      is_active: true,
      is_verified: true,
    };

    vi.spyOn(authService, "refreshSession").mockResolvedValue({
      access_token: "test-access-token",
      token_type: "bearer",
      expires_in: 900,
      user: demoUser,
    });
    vi.spyOn(authService, "getCurrentUser").mockResolvedValue(demoUser);
  });

  it("renders the dashboard shell with all 12 sidebar navigation items", async () => {
    renderWithProviders();

    expect(
      await screen.findByRole(
        "heading",
        { name: /welcome back/i },
        { timeout: 5000 }
      )
    ).toBeInTheDocument();

    const sidebar = screen.getByLabelText("Sidebar");
    const navLinks = within(sidebar).getAllByRole("link");
    // 12 module links + 1 brand link
    expect(navLinks.length).toBe(13);
    expect(within(sidebar).getByText("SLA Tracking")).toBeInTheDocument();
    expect(within(sidebar).getByText("Audit Logs")).toBeInTheDocument();
  });

  it("toggles and persists light/dark theme preference without reload", async () => {
    renderWithProviders();
    await screen.findByRole("heading", { name: /welcome back/i });

    const toggleButton = screen.getByRole("button", {
      name: /switch to dark mode/i,
    });
    fireEvent.click(toggleButton);

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem("cloudflow-theme")).toBe("dark");

    const lightButton = screen.getByRole("button", {
      name: /switch to light mode/i,
    });
    fireEvent.click(lightButton);

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(window.localStorage.getItem("cloudflow-theme")).toBe("light");
  });

  it("opens quick-action modal and emits toast notification on submit", async () => {
    renderWithProviders();
    await screen.findByRole("heading", { name: /welcome back/i });

    fireEvent.click(screen.getByRole("button", { name: /new task/i }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Create Workflow Task")).toBeInTheDocument();

    const titleInput = within(dialog).getByLabelText(/task title/i);
    fireEvent.change(titleInput, {
      target: { value: "Verify ECS health probes" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /create task/i }));

    expect(screen.getByText(/task drafted under core/i)).toBeInTheDocument();
  });

  it("filters the recent projects table via header search input", async () => {
    renderWithProviders();
    await screen.findByRole("heading", { name: /welcome back/i });

    const searchInput = screen.getByRole("searchbox", {
      name: /search workspace/i,
    });
    fireEvent.change(searchInput, { target: { value: "Payment" } });

    expect(screen.getByText("Payment Gateway Resilience")).toBeInTheDocument();
    expect(
      screen.queryByText("Core Identity & Multi-Tenancy")
    ).not.toBeInTheDocument();
  });

  it("validates accessible Input, Button, ConfirmDialog, Table, and Pagination primitives", () => {
    const onConfirm = vi.fn();
    const onPageChange = vi.fn();

    render(
      <div>
        <Button loading>Saving</Button>
        <Input label="Workspace Name" error="Required field" required />
        <Table
          columns={[{ key: "name", header: "Name", render: (r: { id: string; name: string }) => r.name }]}
          data={[]}
          rowKey={(r) => r.id}
          emptyTitle="Empty Table"
          emptyDescription="Nothing to display"
        />
        <Pagination
          currentPage={1}
          totalPages={3}
          totalItems={12}
          pageSize={4}
          onPageChange={onPageChange}
        />
        <ConfirmDialog
          open
          onClose={() => {}}
          onConfirm={onConfirm}
          title="Delete item?"
          description="Cannot be undone."
        />
      </div>
    );

    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
    expect(screen.getByLabelText(/workspace name/i)).toHaveAttribute(
      "aria-invalid",
      "true"
    );
    expect(screen.getByText("Empty Table")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    fireEvent.click(screen.getByRole("button", { name: /^confirm$/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
