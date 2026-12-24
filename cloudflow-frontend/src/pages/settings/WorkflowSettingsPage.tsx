import { GitBranch, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LoadingIndicator,
  Select,
} from "@/components/common";
import { useAuth } from "@/hooks/useAuth";
import {
  useUpdateWorkflowDefault,
  useWorkflowDefaultSettings,
} from "@/hooks/useSettings";
import { useToast } from "@/hooks/useToast";
import { getMockOrganizationSnapshot } from "@/mocks/organizationMock";
import { useSettingsDirtyTracker } from "@/pages/settings/SettingsPage";
import { ROLES } from "@/types/roles";

export function WorkflowSettingsPage() {
  const { role, organization } = useAuth();
  const { showToast } = useToast();
  const { setSectionDirty } = useSettingsDirtyTracker();

  const isSuperAdmin = role === ROLES.SUPER_ADMIN;
  const allOrgs = isSuperAdmin ? getMockOrganizationSnapshot() : [];
  const [selectedOrgId, setSelectedOrgId] = useState<number | undefined>(
    isSuperAdmin ? organization.id ?? allOrgs[0]?.id ?? 1 : undefined
  );

  const query = useWorkflowDefaultSettings(selectedOrgId);
  const updateMutation = useUpdateWorkflowDefault();

  const [selectedWorkflowId, setSelectedWorkflowId] = useState<number | null>(
    null
  );

  useEffect(() => {
    if (query.data) {
      setSelectedWorkflowId(query.data.defaultWorkflowId);
      setSectionDirty(false);
    }
  }, [query.data, setSectionDirty]);

  useEffect(() => {
    return () => setSectionDirty(false);
  }, [setSectionDirty]);

  if (query.isLoading) {
    return <LoadingIndicator label="Loading workflow defaults..." fullHeight />;
  }

  if (query.isError || !query.data) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium text-status-danger-text">
          {query.error instanceof Error
            ? query.error.message
            : "Workflow settings unavailable."}
        </p>
      </Card>
    );
  }

  const data = query.data;
  const readOnly = !data.canEdit;
  const dirty =
    selectedWorkflowId !== null && selectedWorkflowId !== data.defaultWorkflowId;

  const handleSave = async () => {
    if (selectedWorkflowId === null) return;
    const chosen = data.workflows.find((w) => w.id === selectedWorkflowId);
    if (chosen && !chosen.isActive) {
      showToast({
        title: "Inactive workflow rejected",
        description: "Only active workflows can be set as the organization default.",
        variant: "danger",
      });
      return;
    }

    try {
      await updateMutation.mutateAsync({ workflowId: selectedWorkflowId });
      setSectionDirty(false);
      showToast({
        title: "Default workflow updated",
        description: `Projects without a workflow override now use "${chosen?.name ?? "selected workflow"}".`,
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "Could not update workflow default",
        description: err instanceof Error ? err.message : "Update failed.",
        variant: "danger",
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <GitBranch className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Organization Workflow Defaults
            </CardTitle>
            <CardDescription>
              Reuses the existing workflow store for {data.organizationName}. Inactive workflows cannot be assigned as default.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {readOnly && <Badge variant="warning">View only</Badge>}
            <Link
              to="/workflows"
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              Open Workflows
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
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
              Only Organization Administrators can modify the default workflow for their tenant.
            </div>
          )}

          <div className="space-y-2.5">
            {data.workflows.map((wf) => {
              const isSelected = selectedWorkflowId === wf.id;
              return (
                <label
                  key={wf.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-surface-border p-3.5 text-sm hover:bg-surface-subtle/40"
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="defaultWorkflow"
                      value={wf.id}
                      checked={isSelected}
                      disabled={readOnly || !wf.isActive}
                      onChange={() => {
                        setSelectedWorkflowId(wf.id);
                        setSectionDirty(wf.id !== data.defaultWorkflowId);
                      }}
                      className="mt-1 h-4 w-4 text-brand-600"
                    />
                    <div>
                      <p className="font-semibold text-ink-primary">{wf.name}</p>
                      <p className="text-xs text-ink-secondary">
                        {wf.description}
                      </p>
                      <p className="mt-1 text-2xs text-ink-muted">
                        v{wf.version} · {wf.stages.length} stages ·{" "}
                        {wf.transitions.length} transitions
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {wf.isDefault && (
                      <Badge variant="brand" size="sm">
                        Current Default
                      </Badge>
                    )}
                    <Badge
                      variant={wf.isActive ? "success" : "neutral"}
                      size="sm"
                      dot
                    >
                      {wf.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </label>
              );
            })}
          </div>

          {!readOnly && (
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!dirty}
                onClick={() => {
                  setSelectedWorkflowId(data.defaultWorkflowId);
                  setSectionDirty(false);
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                loading={updateMutation.isPending}
                disabled={!dirty}
                leftIcon={<Save className="h-4 w-4" />}
                onClick={() => void handleSave()}
              >
                Set Default Workflow
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
