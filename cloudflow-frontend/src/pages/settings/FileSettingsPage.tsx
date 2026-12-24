import { FolderCog, Save } from "lucide-react";
import { useEffect, useState } from "react";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  LoadingIndicator,
  Select,
} from "@/components/common";
import { useAuth } from "@/hooks/useAuth";
import {
  useFileManagementSettings,
  useUpdateFileManagementSettings,
} from "@/hooks/useSettings";
import { useToast } from "@/hooks/useToast";
import { getMockOrganizationSnapshot } from "@/mocks/organizationMock";
import { useSettingsDirtyTracker } from "@/pages/settings/SettingsPage";
import { fileManagementSettingsSchema } from "@/schemas/settings.schema";
import {
  FILE_CATEGORY_LABELS,
  FILE_VISIBILITY_LABELS,
  type FileCategory,
  type FileVisibility,
} from "@/types/file.types";
import { ROLES } from "@/types/roles";

const ALL_FILE_CATEGORIES: FileCategory[] = [
  "DOCUMENT",
  "IMAGE",
  "SPREADSHEET",
  "PRESENTATION",
  "ARCHIVE",
  "OTHER",
];

export function FileSettingsPage() {
  const { role, organization } = useAuth();
  const { showToast } = useToast();
  const { setSectionDirty } = useSettingsDirtyTracker();

  const isSuperAdmin = role === ROLES.SUPER_ADMIN;
  const allOrgs = isSuperAdmin ? getMockOrganizationSnapshot() : [];
  const [selectedOrgId, setSelectedOrgId] = useState<number | undefined>(
    isSuperAdmin ? organization.id ?? allOrgs[0]?.id ?? 1 : undefined
  );

  const query = useFileManagementSettings(selectedOrgId);
  const updateMutation = useUpdateFileManagementSettings(selectedOrgId);

  const [maxMb, setMaxMb] = useState("10");
  const [extensionsInput, setExtensionsInput] = useState("");
  const [categories, setCategories] = useState<FileCategory[]>([]);
  const [defaultVisibility, setDefaultVisibility] =
    useState<FileVisibility>("ORGANIZATION");
  const [restrictExternalSharing, setRestrictExternalSharing] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [localDirty, setLocalDirty] = useState(false);

  useEffect(() => {
    if (query.data) {
      setMaxMb(
        String(Math.round(query.data.maxUploadSizeBytes / (1024 * 1024)))
      );
      setExtensionsInput(query.data.allowedExtensions.join(", "));
      setCategories([...query.data.allowedCategories]);
      setDefaultVisibility(query.data.defaultVisibility);
      setRestrictExternalSharing(query.data.restrictExternalSharing);
      setLocalDirty(false);
      setSectionDirty(false);
      setFormError(null);
    }
  }, [query.data, setSectionDirty]);

  useEffect(() => {
    return () => setSectionDirty(false);
  }, [setSectionDirty]);

  if (query.isLoading) {
    return <LoadingIndicator label="Loading file settings..." fullHeight />;
  }

  if (query.isError || !query.data) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium text-status-danger-text">
          {query.error instanceof Error
            ? query.error.message
            : "File management settings unavailable."}
        </p>
      </Card>
    );
  }

  const data = query.data;
  const readOnly = !data.canEdit;

  const markDirty = () => {
    setLocalDirty(true);
    setSectionDirty(true);
  };

  const handleSave = async () => {
    setFormError(null);
    const parsedMb = Number(maxMb);
    const parsedExtensions = extensionsInput
      .split(",")
      .map((s) => s.trim().toLowerCase().replace(/^\./, ""))
      .filter(Boolean);

    const payload = {
      maxUploadSizeBytes: Math.round(parsedMb * 1024 * 1024),
      allowedExtensions: parsedExtensions,
      allowedCategories: categories,
      defaultVisibility,
      restrictExternalSharing,
    };

    const check = fileManagementSettingsSchema.safeParse(payload);
    if (!check.success) {
      setFormError(
        check.error.issues[0]?.message ?? "Invalid file policy settings."
      );
      return;
    }

    try {
      await updateMutation.mutateAsync(check.data);
      setLocalDirty(false);
      setSectionDirty(false);
      showToast({
        title: "File upload settings saved",
        description:
          "Updated upload constraints apply to future simulated uploads without altering existing files.",
        variant: "success",
      });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save file settings."
      );
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <FolderCog className="h-4 w-4 text-brand-600" aria-hidden="true" />
              File Management & Upload Policy
            </CardTitle>
            <CardDescription>
              Simulated local validation policy for {data.organizationName}. No Amazon S3 bucket configuration is connected in mock mode; existing files are never modified.
            </CardDescription>
          </div>
          <Badge variant="warning" size="sm">
            Simulated Storage Policy
          </Badge>
        </CardHeader>
        <CardContent className="space-y-5">
          {isSuperAdmin && allOrgs.length > 0 && (
            <div className="max-w-xs">
              <Select
                label="Target Organization"
                aria-label="Target Organization"
                options={allOrgs.map((o) => ({
                  value: String(o.id),
                  label: o.name,
                }))}
                value={String(data.organizationId)}
                onChange={(e) => setSelectedOrgId(Number(e.target.value))}
              />
            </div>
          )}

          {readOnly && (
            <div className="rounded-lg border border-status-warning-border bg-status-warning-bg px-3.5 py-2.5 text-xs text-status-warning-text">
              View-only mode: only Organization Administrators and Platform Administrators can modify upload restrictions.
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-status-danger-border bg-status-danger-bg px-3.5 py-2.5 text-xs text-status-danger-text"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Maximum Upload Size (MB)"
              type="number"
              min={1}
              max={50}
              disabled={readOnly}
              value={maxMb}
              onChange={(e) => {
                setMaxMb(e.target.value);
                markDirty();
              }}
            />

            <Select
              label="Default File Visibility"
              aria-label="Default File Visibility"
              disabled={readOnly}
              options={(
                Object.entries(FILE_VISIBILITY_LABELS) as Array<
                  [FileVisibility, string]
                >
              ).map(([value, label]) => ({ value, label }))}
              value={defaultVisibility}
              onChange={(e) => {
                setDefaultVisibility(e.target.value as FileVisibility);
                markDirty();
              }}
            />
          </div>

          <Input
            label="Allowed File Extensions (comma-separated, executable types blocked)"
            disabled={readOnly}
            value={extensionsInput}
            onChange={(e) => {
              setExtensionsInput(e.target.value);
              markDirty();
            }}
          />

          <div className="space-y-2">
            <p className="text-sm font-medium text-ink-primary">
              Allowed File Categories
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              {ALL_FILE_CATEGORIES.map((cat) => {
                const checked = categories.includes(cat);
                return (
                  <label
                    key={cat}
                    className="flex items-center gap-2 rounded-lg border border-surface-border px-3 py-2 text-xs"
                  >
                    <input
                      type="checkbox"
                      disabled={readOnly}
                      checked={checked}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...categories, cat]
                          : categories.filter((c) => c !== cat);
                        setCategories(next);
                        markDirty();
                      }}
                    />
                    <span className="font-medium text-ink-primary">
                      {FILE_CATEGORY_LABELS[cat]}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-lg border border-surface-border p-3.5 text-sm">
            <input
              type="checkbox"
              disabled={readOnly}
              checked={restrictExternalSharing}
              onChange={(e) => {
                setRestrictExternalSharing(e.target.checked);
                markDirty();
              }}
              className="mt-0.5 h-4 w-4 rounded border-surface-border text-brand-500"
            />
            <div>
              <span className="font-medium text-ink-primary">
                Restrict unauthenticated external file sharing
              </span>
              <p className="text-xs text-ink-muted">
                Enforces tenant-scoped visibility defaults across simulated attachments.
              </p>
            </div>
          </label>

          {!readOnly && (
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!localDirty}
                onClick={() => {
                  setMaxMb(
                    String(Math.round(data.maxUploadSizeBytes / (1024 * 1024)))
                  );
                  setExtensionsInput(data.allowedExtensions.join(", "));
                  setCategories([...data.allowedCategories]);
                  setDefaultVisibility(data.defaultVisibility);
                  setRestrictExternalSharing(data.restrictExternalSharing);
                  setLocalDirty(false);
                  setSectionDirty(false);
                  setFormError(null);
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                loading={updateMutation.isPending}
                leftIcon={<Save className="h-4 w-4" />}
                onClick={() => void handleSave()}
              >
                Save File Policy
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
