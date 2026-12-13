import {
  Activity,
  ArrowLeft,
  BellRing,
  Calendar,
  Clock,
  FolderKanban,
  Pencil,
  ShieldAlert,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  LoadingIndicator,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { SlaStatusBadge } from "@/components/sla/SlaStatusBadge";
import { useIncidentsList } from "@/hooks/useIncidents";
import { useProjectsList } from "@/hooks/useProjects";
import {
  useSlaActor,
  useSlaPolicy,
  useSlaPolicyActivity,
} from "@/hooks/useSla";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { canManageSlaPolicies, resolveEffectiveIncidentSlaPolicy } from "@/mocks/slaMock";
import { SLA_DATA_MODE } from "@/services/sla.service";
import type { IncidentSeverity } from "@/types/incident.types";
import { WEEKDAY_LABELS } from "@/types/sla.types";
import { evaluateOverallSla, formatDurationMinutes } from "@/utils/slaCalculator";

const SEVERITIES: IncidentSeverity[] = ["SEV1", "SEV2", "SEV3", "SEV4"];

export function SlaPolicyDetailsPage() {
  const { policyId } = useParams();
  const numericId = Number(policyId);
  const navigate = useNavigate();
  const actor = useSlaActor();
  const canManage = canManageSlaPolicies(actor);

  const policyQuery = useSlaPolicy(numericId);
  const activityQuery = useSlaPolicyActivity(numericId);
  const projectsQuery = useProjectsList({ pageSize: 50 });
  const incidentsQuery = useIncidentsList({ pageSize: 50 });

  const policy = policyQuery.data;

  const assignedProjects = (projectsQuery.data?.items ?? []).filter(
    (p) =>
      policy &&
      p.organizationId === policy.organizationId &&
      (p.slaPolicyId === policy.id ||
        (!p.slaPolicyId && policy.applicableProjectIds.includes(p.id)) ||
        (!p.slaPolicyId && policy.isDefault))
  );

  const associatedIncidents = (incidentsQuery.data?.items ?? []).filter((inc) => {
    if (!policy) return false;
    const resolved = resolveEffectiveIncidentSlaPolicy(inc);
    return resolved.policy?.id === policy.id;
  });

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "SLA Policies", href: "/sla" },
        { label: policy ? policy.name : "Policy Details" },
      ]}
    >
      {policyQuery.isLoading ? (
        <LoadingIndicator label="Loading SLA policy..." fullHeight />
      ) : policyQuery.isError || !policy ? (
        <Card className="p-8 text-center">
          <p className="font-semibold text-status-danger-text">
            SLA policy unavailable
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {policyQuery.error instanceof Error
              ? policyQuery.error.message
              : "Not found."}
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => navigate("/sla")}
          >
            Back to SLA Policies
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={policy.name}
            description={`${policy.organizationName} · Updated ${policy.updatedAt}`}
            badge={
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={policy.status === "ACTIVE" ? "success" : "neutral"}
                >
                  {policy.status === "ACTIVE" ? "Active" : "Inactive"}
                </Badge>
                {policy.isDefault && <Badge variant="brand">Org Default</Badge>}
                <Badge
                  variant={SLA_DATA_MODE === "mock" ? "warning" : "success"}
                  dot
                >
                  {SLA_DATA_MODE === "mock" ? "Mock mode" : "Live API"}
                </Badge>
              </div>
            }
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => navigate("/sla")}
                >
                  All Policies
                </Button>
                {canManage && (
                  <Button
                    leftIcon={<Pencil className="h-4 w-4" />}
                    onClick={() => navigate(`/sla/${policy.id}/edit`)}
                  >
                    Edit Policy
                  </Button>
                )}
              </div>
            }
          />

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-sm">Overview & Targets</CardTitle>
                <CardDescription>{policy.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-surface-border text-ink-muted">
                        <th className="py-2 pr-4 font-semibold">Severity</th>
                        <th className="py-2 pr-4 font-semibold">
                          Response Target
                        </th>
                        <th className="py-2 pr-4 font-semibold">
                          Resolution Target
                        </th>
                        <th className="py-2 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-border">
                      {SEVERITIES.map((sev) => {
                        const target = policy.targets[sev];
                        const enabled = policy.applicableSeverities.includes(sev);
                        return (
                          <tr key={sev}>
                            <td className="py-2.5 pr-4 font-mono font-semibold text-ink-primary">
                              {sev}
                            </td>
                            <td className="py-2.5 pr-4 tabular-nums text-ink-secondary">
                              {formatDurationMinutes(target.responseTargetMinutes)}
                            </td>
                            <td className="py-2.5 pr-4 tabular-nums text-ink-secondary">
                              {formatDurationMinutes(target.resolutionTargetMinutes)}
                            </td>
                            <td className="py-2.5">
                              <Badge
                                variant={enabled ? "success" : "neutral"}
                                size="sm"
                              >
                                {enabled ? "Covered" : "Excluded"}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-brand-500" />
                    Business Hours
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-ink-secondary">
                  {policy.businessHours.is24x7 ? (
                    <p className="font-semibold text-ink-primary">
                      24/7 Continuous Coverage ({policy.businessHours.timezone})
                    </p>
                  ) : (
                    <>
                      <p>
                        Time zone:{" "}
                        <strong className="text-ink-primary">
                          {policy.businessHours.timezone}
                        </strong>
                      </p>
                      <p>
                        Hours:{" "}
                        <strong className="tabular-nums text-ink-primary">
                          {policy.businessHours.startTime} –{" "}
                          {policy.businessHours.endTime}
                        </strong>
                      </p>
                      <p>
                        Days:{" "}
                        {policy.businessHours.workingDays
                          .map((d) => WEEKDAY_LABELS[d])
                          .join(", ")}
                      </p>
                      <p>
                        Holidays:{" "}
                        {policy.businessHours.holidayDates.length > 0
                          ? policy.businessHours.holidayDates.join(", ")
                          : "None configured"}
                      </p>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <BellRing className="h-4 w-4 text-status-warning-text" />
                    Escalation Policy
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs">
                  {policy.escalationPolicyId && policy.escalationPolicyName ? (
                    <Link
                      to={`/escalation-policies/${policy.escalationPolicyId}`}
                      className="font-semibold text-brand-600 hover:underline"
                    >
                      {policy.escalationPolicyName}
                    </Link>
                  ) : (
                    <p className="text-ink-muted">No escalation policy linked.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <FolderKanban className="h-4 w-4 text-brand-500" />
                  Assigned Projects ({assignedProjects.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {assignedProjects.length === 0 ? (
                  <p className="text-xs text-ink-muted">
                    No projects currently resolve to this policy.
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {assignedProjects.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center justify-between rounded border border-surface-border px-3 py-2"
                      >
                        <Link
                          to={`/projects/${p.id}`}
                          className="font-medium text-brand-600 hover:underline"
                        >
                          <span className="font-mono">{p.key}</span> · {p.name}
                        </Link>
                        <Badge variant="neutral" size="sm">
                          {p.slaPolicyId === policy.id
                            ? "Explicit"
                            : policy.applicableProjectIds.includes(p.id)
                              ? "Policy Scope"
                              : "Org Default"}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <ShieldAlert className="h-4 w-4 text-status-danger-text" />
                  Associated Incidents ({associatedIncidents.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {associatedIncidents.length === 0 ? (
                  <EmptyState
                    icon={<Calendar className="h-5 w-5" />}
                    title="No incidents evaluated under this policy"
                    description="Linked project or default-scoped incidents will appear here."
                  />
                ) : (
                  <ul className="space-y-2 text-xs">
                    {associatedIncidents.map((inc) => {
                      const evaluation = evaluateOverallSla(inc, policy);
                      return (
                        <li
                          key={inc.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded border border-surface-border px-3 py-2"
                        >
                          <Link
                            to={`/incidents/${inc.id}`}
                            className="font-medium text-ink-primary hover:text-brand-600"
                          >
                            <span className="font-mono text-brand-600">
                              {inc.incidentNumber}
                            </span>{" "}
                            · {inc.title}
                          </Link>
                          <SlaStatusBadge
                            status={evaluation.overallStatus}
                            simulated
                          />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Activity className="h-4 w-4 text-brand-500" />
                Policy Activity History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {(activityQuery.data ?? []).length === 0 ? (
                <p className="text-xs text-ink-muted">No recent policy updates.</p>
              ) : (
                <ol className="space-y-2 text-xs">
                  {(activityQuery.data ?? []).map((act) => (
                    <li
                      key={act.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded border border-surface-border px-3 py-2"
                    >
                      <span>
                        <strong className="text-ink-primary">
                          {act.actorName}
                        </strong>{" "}
                        · {act.description}
                      </span>
                      <span className="tabular-nums text-ink-muted">
                        {act.timestamp.slice(0, 16).replace("T", " ")}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}
