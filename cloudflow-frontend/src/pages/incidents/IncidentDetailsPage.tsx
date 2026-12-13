import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BellRing,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  MessageSquare,
  Pencil,
  RotateCcw,
  Send,
  ShieldAlert,
  Timer,
  UserPlus,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  LoadingIndicator,
  Modal,
  Select,
  Textarea,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { IncidentAssignee } from "@/components/incidents/IncidentAssignee";
import { IncidentAssignmentModal } from "@/components/incidents/IncidentAssignmentModal";
import { IncidentCategoryBadge } from "@/components/incidents/IncidentCategoryBadge";
import { IncidentPriorityBadge } from "@/components/incidents/IncidentPriorityBadge";
import { IncidentSeverityBadge } from "@/components/incidents/IncidentSeverityBadge";
import { IncidentSlaBadge } from "@/components/incidents/IncidentSlaBadge";
import { IncidentStatusBadge } from "@/components/incidents/IncidentStatusBadge";
import { EscalationTimeline } from "@/components/escalations/EscalationTimeline";
import { SlaStatusBadge } from "@/components/sla/SlaStatusBadge";
import { UserRoleBadge } from "@/components/users/UserStatusBadges";
import { useAuth } from "@/hooks/useAuth";
import {
  useEscalationHistory,
  useEvaluateIncidentEscalations,
} from "@/hooks/useEscalations";
import {
  useAddIncidentComment,
  useAssignIncident,
  useIncidentActivity,
  useIncidentActor,
  useIncidentComments,
  useIncidentDetails,
  useReopenIncident,
  useUpdateIncidentStatus,
} from "@/hooks/useIncidents";
import {
  useAssignIncidentSlaPolicy,
  useIncidentSla,
  useSlaActor,
  useSlaPolicies,
} from "@/hooks/useSla";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import {
  canAssignIncident,
  canCommentOnIncident,
  canEditIncident,
  canExecuteIncidentTransition,
} from "@/mocks/incidentMock";
import { canAssignIncidentSlaPolicy } from "@/mocks/slaMock";
import { formatDurationMinutes } from "@/utils/slaCalculator";
import {
  resolveIncidentSchema,
  type ResolveIncidentFormValues,
} from "@/schemas/incident.schema";
import { INCIDENT_DATA_MODE } from "@/services/incident.service";
import { teamService } from "@/services/team.service";
import { userService } from "@/services/user.service";
import {
  INCIDENT_ALLOWED_TRANSITIONS,
  INCIDENT_STATUS_LABELS,
  type IncidentStatus,
} from "@/types/incident.types";
import { cn } from "@/utils/cn";

type IncidentTab = "overview" | "timeline" | "comments";

export function IncidentDetailsPage() {
  const { incidentId } = useParams();
  const numericId = Number(incidentId);
  const navigate = useNavigate();
  const { role } = useAuth();
  const actor = useIncidentActor();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<IncidentTab>("overview");
  const [assignOpen, setAssignOpen] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [confirmReopenOpen, setConfirmReopenOpen] = useState(false);
  const [commentText, setCommentText] = useState("");

  const incidentQuery = useIncidentDetails(numericId);
  const incident = incidentQuery.data;
  const commentsQuery = useIncidentComments(numericId);
  const activityQuery = useIncidentActivity(numericId);

  const usersQuery = useQuery({
    queryKey: ["users", "incident-detail", incident?.organizationId, role],
    queryFn: () =>
      userService.listUsers(
        { organizationId: incident?.organizationId ?? "all", pageSize: 50 },
        { role, organizationId: incident?.organizationId ?? null }
      ),
    enabled: Boolean(incident),
  });

  const teamsQuery = useQuery({
    queryKey: ["teams", "incident-detail", incident?.organizationId, role],
    queryFn: () =>
      teamService.listTeams(
        { organizationId: incident?.organizationId ?? "all", pageSize: 50 },
        { role, organizationId: incident?.organizationId ?? null }
      ),
    enabled: Boolean(incident),
  });

  const statusMutation = useUpdateIncidentStatus(numericId);
  const assignMutation = useAssignIncident(numericId);
  const reopenMutation = useReopenIncident(numericId);
  const commentMutation = useAddIncidentComment(numericId);

  const slaActor = useSlaActor();
  const slaQuery = useIncidentSla(numericId);
  const slaPoliciesQuery = useSlaPolicies({ status: "ACTIVE", pageSize: 50 });
  const assignSlaMutation = useAssignIncidentSlaPolicy(numericId);
  const escalationHistoryQuery = useEscalationHistory({ incidentId: numericId });
  const evaluateEscalationsMutation = useEvaluateIncidentEscalations(numericId);

  const canAssignSla = incident
    ? canAssignIncidentSlaPolicy(incident, slaActor)
    : false;
  const orgActiveSlaPolicies = (slaPoliciesQuery.data?.items ?? []).filter(
    (p) =>
      incident &&
      p.organizationId === incident.organizationId &&
      p.status === "ACTIVE"
  );

  const resolveForm = useForm<ResolveIncidentFormValues>({
    resolver: zodResolver(resolveIncidentSchema),
    defaultValues: { resolutionSummary: "" },
  });

  const canEdit = incident ? canEditIncident(incident, actor) : false;
  const canAssign = incident ? canAssignIncident(incident, actor) : false;
  const canComment = incident ? canCommentOnIncident(incident, actor) : false;
  const canReopen = incident
    ? (incident.status === "RESOLVED" || incident.status === "CLOSED") &&
      canExecuteIncidentTransition(incident, "INVESTIGATING", actor)
    : false;

  const allowedStatusTargets = incident
    ? (INCIDENT_ALLOWED_TRANSITIONS[incident.status] ?? []).filter((st) =>
        canExecuteIncidentTransition(incident, st, actor)
      )
    : [];

  const handleStatusChange = async (nextStatus: IncidentStatus) => {
    if (!incident || nextStatus === incident.status) return;
    if (nextStatus === "RESOLVED") {
      resolveForm.reset({ resolutionSummary: incident.resolutionSummary ?? "" });
      setResolveOpen(true);
      return;
    }
    if (nextStatus === "CLOSED") {
      setConfirmCloseOpen(true);
      return;
    }

    try {
      const updated = await statusMutation.mutateAsync({ status: nextStatus });
      showToast({
        title: `Status updated to ${INCIDENT_STATUS_LABELS[updated.status]}`,
        description: `${updated.incidentNumber} transitioned (local mock state).`,
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: "Transition blocked",
        description:
          error instanceof Error ? error.message : "Could not update status.",
        variant: "danger",
      });
    }
  };

  const handleResolveSubmit = async (values: ResolveIncidentFormValues) => {
    if (!incident) return;
    try {
      const updated = await statusMutation.mutateAsync({
        status: "RESOLVED",
        resolutionSummary: values.resolutionSummary,
      });
      setResolveOpen(false);
      showToast({
        title: `${updated.incidentNumber} resolved`,
        description: "Resolution summary saved (local mock state).",
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: "Cannot resolve incident",
        description:
          error instanceof Error ? error.message : "Resolution failed.",
        variant: "danger",
      });
    }
  };

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (trimmed.length < 2) return;
    await commentMutation.mutateAsync(trimmed);
    setCommentText("");
    showToast({
      title: "Comment added",
      description: "Saved to local mock state.",
      variant: "success",
    });
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Incidents", href: "/incidents" },
        { label: incident ? incident.incidentNumber : "Incident Details" },
      ]}
    >
      {incidentQuery.isLoading ? (
        <LoadingIndicator label="Loading incident details..." fullHeight />
      ) : incidentQuery.isError || !incident ? (
        <Card className="p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-text">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-base font-semibold text-ink-primary">
            Incident unavailable
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {incidentQuery.error instanceof Error
              ? incidentQuery.error.message
              : "Incident not found or outside your authorized workspace."}
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => navigate("/incidents")}
          >
            Back to Incidents
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={incident.title}
            description={`${incident.incidentNumber} · ${incident.organizationName} · Team ${incident.teamName}`}
            badge={
              <div className="flex flex-wrap items-center gap-2">
                <IncidentSeverityBadge severity={incident.severity} size="md" showFullLabel />
                <IncidentPriorityBadge priority={incident.priority} size="md" />
                <IncidentStatusBadge status={incident.status} size="md" />
                <IncidentCategoryBadge category={incident.category} size="md" />
                <Badge
                  variant={INCIDENT_DATA_MODE === "mock" ? "warning" : "success"}
                  dot
                >
                  {INCIDENT_DATA_MODE === "mock" ? "Mock data" : "Live data"}
                </Badge>
              </div>
            }
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => navigate("/incidents")}
                >
                  All Incidents
                </Button>

                {allowedStatusTargets.length > 0 && (
                  <div className="w-48">
                    <Select
                      aria-label="Update incident status"
                      value={incident.status}
                      disabled={statusMutation.isPending}
                      options={[
                        {
                          value: incident.status,
                          label: INCIDENT_STATUS_LABELS[incident.status],
                        },
                        ...allowedStatusTargets.map((s) => ({
                          value: s,
                          label: `→ ${INCIDENT_STATUS_LABELS[s]}`,
                        })),
                      ]}
                      onChange={(e) =>
                        void handleStatusChange(e.target.value as IncidentStatus)
                      }
                    />
                  </div>
                )}

                {canAssign && (
                  <Button
                    variant="outline"
                    leftIcon={<UserPlus className="h-4 w-4" />}
                    onClick={() => setAssignOpen(true)}
                  >
                    Assign
                  </Button>
                )}

                {canEdit && (
                  <Button
                    variant="outline"
                    leftIcon={<Pencil className="h-4 w-4" />}
                    onClick={() => navigate(`/incidents/${incident.id}/edit`)}
                  >
                    Edit
                  </Button>
                )}

                {canReopen && (
                  <Button
                    variant="outline"
                    leftIcon={<RotateCcw className="h-4 w-4" />}
                    onClick={() => setConfirmReopenOpen(true)}
                  >
                    Reopen
                  </Button>
                )}
              </div>
            }
          />

          <Card className="p-4 space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Timer className="h-4 w-4 text-brand-500" aria-hidden="true" />
                  <span className="text-sm font-semibold text-ink-primary">
                    SLA Compliance & Targets
                  </span>
                  {slaQuery.data?.policyId ? (
                    <Link
                      to={`/sla/${slaQuery.data.policyId}`}
                      className="text-xs font-medium text-brand-600 hover:underline"
                    >
                      {slaQuery.data.policyName}
                    </Link>
                  ) : (
                    <span className="text-xs text-ink-muted">
                      {slaQuery.data?.policyName ?? "Evaluating policy..."}
                    </span>
                  )}
                  {slaQuery.data && (
                    <Badge variant="neutral" size="sm">
                      {slaQuery.data.resolutionSource === "incident"
                        ? "Incident Override"
                        : slaQuery.data.resolutionSource === "project"
                          ? "Project Policy"
                          : slaQuery.data.resolutionSource === "org_default"
                            ? "Org Default"
                            : "Fallback"}
                    </Badge>
                  )}
                </div>
                <IncidentSlaBadge
                  incident={incident}
                  evaluation={slaQuery.data}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canAssignSla && (
                  <div className="w-60">
                    <Select
                      aria-label="Incident SLA policy assignment"
                      value={
                        incident.slaPolicyId ? String(incident.slaPolicyId) : ""
                      }
                      disabled={assignSlaMutation.isPending}
                      options={[
                        {
                          value: "",
                          label: "Inherit project / org default SLA",
                        },
                        ...orgActiveSlaPolicies.map((p) => ({
                          value: String(p.id),
                          label: p.name,
                        })),
                      ]}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const nextPolicyId = raw ? Number(raw) : null;
                        void assignSlaMutation
                          .mutateAsync(nextPolicyId)
                          .then((evalRes) => {
                            showToast({
                              title: "Incident SLA policy updated",
                              description: `Evaluating with "${evalRes.policyName}" (historical activity preserved).`,
                              variant: "success",
                            });
                          })
                          .catch((err) => {
                            showToast({
                              title: "SLA assignment failed",
                              description:
                                err instanceof Error
                                  ? err.message
                                  : "Could not assign SLA policy.",
                              variant: "danger",
                            });
                          });
                      }}
                    />
                  </div>
                )}

                {canAssignSla && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    leftIcon={<BellRing className="h-3.5 w-3.5" />}
                    loading={evaluateEscalationsMutation.isPending}
                    onClick={() => {
                      void evaluateEscalationsMutation
                        .mutateAsync(undefined)
                        .then((res) => {
                          showToast({
                            title:
                              res.triggeredEvents.length > 0
                                ? `Recorded ${res.triggeredEvents.length} simulated escalation(s)`
                                : "No new escalation levels triggered",
                            description:
                              "Duplicate levels for this incident and policy are skipped automatically.",
                            variant:
                              res.triggeredEvents.length > 0
                                ? "warning"
                                : "info",
                          });
                        });
                    }}
                  >
                    Evaluate Escalations (Simulated)
                  </Button>
                )}
              </div>
            </div>

            {slaQuery.data && (
              <div className="grid gap-3 border-t border-surface-border pt-3 text-xs sm:grid-cols-2">
                <div className="rounded-lg border border-surface-border bg-surface-subtle/40 p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink-primary">
                      Response SLA
                    </span>
                    <SlaStatusBadge status={slaQuery.data.responseStatus} />
                  </div>
                  <p className="tabular-nums text-ink-secondary">
                    Elapsed:{" "}
                    <strong>
                      {formatDurationMinutes(
                        slaQuery.data.responseElapsedMinutes
                      )}
                    </strong>{" "}
                    / Target:{" "}
                    <strong>
                      {formatDurationMinutes(
                        slaQuery.data.responseTargetMinutes
                      )}
                    </strong>{" "}
                    · Remaining:{" "}
                    <strong>
                      {formatDurationMinutes(
                        slaQuery.data.responseRemainingMinutes
                      )}
                    </strong>
                  </p>
                  {slaQuery.data.responseDeadline && (
                    <p className="tabular-nums text-2xs text-ink-muted">
                      Deadline:{" "}
                      {slaQuery.data.responseDeadline
                        .slice(0, 16)
                        .replace("T", " ")}{" "}
                      UTC
                    </p>
                  )}
                </div>

                <div className="rounded-lg border border-surface-border bg-surface-subtle/40 p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink-primary">
                      Resolution SLA
                    </span>
                    <SlaStatusBadge status={slaQuery.data.resolutionStatus} />
                  </div>
                  <p className="tabular-nums text-ink-secondary">
                    Elapsed:{" "}
                    <strong>
                      {formatDurationMinutes(
                        slaQuery.data.resolutionElapsedMinutes
                      )}
                    </strong>{" "}
                    / Target:{" "}
                    <strong>
                      {formatDurationMinutes(
                        slaQuery.data.resolutionTargetMinutes
                      )}
                    </strong>{" "}
                    · Remaining:{" "}
                    <strong>
                      {formatDurationMinutes(
                        slaQuery.data.resolutionRemainingMinutes
                      )}
                    </strong>
                  </p>
                  {slaQuery.data.resolutionDeadline && (
                    <p className="tabular-nums text-2xs text-ink-muted">
                      Deadline:{" "}
                      {slaQuery.data.resolutionDeadline
                        .slice(0, 16)
                        .replace("T", " ")}{" "}
                      UTC
                    </p>
                  )}
                </div>
              </div>
            )}
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Responder & Team
              </p>
              <div className="mt-2">
                <IncidentAssignee
                  name={incident.assigneeName}
                  email={incident.assigneeEmail}
                />
              </div>
              <p className="mt-1.5 text-xs text-ink-muted">
                Team: {incident.teamName} · Reporter: {incident.reporterName}
              </p>
            </Card>

            <Card className="p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Linked Project & Task
              </p>
              {incident.projectId ? (
                <Link
                  to={`/projects/${incident.projectId}`}
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline"
                >
                  <FolderKanban className="h-4 w-4" aria-hidden="true" />
                  {incident.projectKey} · {incident.projectName}
                </Link>
              ) : (
                <p className="mt-2 text-sm text-ink-muted">No project linked</p>
              )}
              {incident.relatedTaskId && (
                <p className="mt-1 text-xs">
                  Related task:{" "}
                  <Link
                    to={`/tasks/${incident.relatedTaskId}`}
                    className="font-mono font-semibold text-brand-600 hover:underline"
                  >
                    {incident.relatedTaskKey}
                  </Link>
                </p>
              )}
            </Card>

            <Card className="p-4">
              <p className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-ink-muted">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Reported / Updated
              </p>
              <p className="mt-2 text-sm font-semibold tabular-nums text-ink-primary">
                {incident.createdAt.slice(0, 10)}
              </p>
              <p className="mt-0.5 text-xs tabular-nums text-ink-muted">
                Last updated {incident.updatedAt.slice(0, 10)}
              </p>
            </Card>

            <Card className="p-4">
              <p className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-ink-muted">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Lifecycle Timestamps
              </p>
              <p className="mt-2 text-xs tabular-nums text-ink-secondary">
                Ack: {incident.acknowledgedAt?.slice(0, 10) ?? "Pending"}
              </p>
              <p className="mt-0.5 text-xs tabular-nums text-ink-secondary">
                Resolved: {incident.resolvedAt?.slice(0, 10) ?? "—"} · Closed:{" "}
                {incident.closedAt?.slice(0, 10) ?? "—"}
              </p>
            </Card>
          </div>

          <div
            role="tablist"
            aria-label="Incident sections"
            className="flex flex-wrap gap-2 border-b border-surface-border pb-2"
          >
            {(
              [
                { id: "overview", label: "Overview" },
                { id: "timeline", label: "Timeline" },
                { id: "comments", label: "Comments" },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    selected
                      ? "border border-brand-200 bg-brand-50 text-brand-700"
                      : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "overview" && (
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Incident Overview</CardTitle>
                  <CardDescription>
                    Reported operational impact and remediation notes for{" "}
                    {incident.incidentNumber}.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {incident.description}
                  </p>

                  {incident.resolutionSummary && (
                    <div className="rounded-lg border border-status-success-border bg-status-success-bg p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-status-success-text">
                        Resolution Summary
                      </p>
                      <p className="mt-1 text-sm text-ink-primary">
                        {incident.resolutionSummary}
                      </p>
                    </div>
                  )}

                  <div className="space-y-2 border-t border-surface-border pt-4">
                    <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                      Simulated Escalation History
                    </h3>
                    <EscalationTimeline
                      events={escalationHistoryQuery.data ?? []}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Attachments Metadata</CardTitle>
                </CardHeader>
                <CardContent>
                  {!incident.attachments || incident.attachments.length === 0 ? (
                    <p className="text-xs text-ink-muted">
                      No diagnostic attachments logged.
                    </p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {incident.attachments.map((att) => (
                        <li
                          key={att.id}
                          className="rounded border border-surface-border px-3 py-2"
                        >
                          <p className="font-mono font-medium text-ink-primary">
                            {att.fileName}
                          </p>
                          <p className="text-2xs text-ink-muted">
                            {att.contentType} · {Math.round(att.sizeBytes / 1024)} KB ·{" "}
                            {att.uploadedBy}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === "timeline" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-brand-500" />
                  Incident Timeline
                </CardTitle>
                <CardDescription>
                  Simulated operational activity for {incident.incidentNumber} (not
                  backed by production Audit Logs yet).
                </CardDescription>
              </CardHeader>
              <CardContent>
                {(activityQuery.data ?? []).length === 0 ? (
                  <EmptyState
                    icon={<Clock className="h-5 w-5" />}
                    title="No timeline events"
                    description="Lifecycle transitions, assignments, and comments will appear here."
                  />
                ) : (
                  <ol className="space-y-3">
                    {(activityQuery.data ?? []).map((act) => (
                      <li
                        key={act.id}
                        className="flex flex-wrap items-start justify-between gap-2 border-b border-surface-border pb-3 text-xs last:border-b-0 last:pb-0"
                      >
                        <div>
                          <span className="font-semibold text-ink-primary">
                            {act.actionType}
                          </span>{" "}
                          · <span className="text-ink-secondary">{act.actorName}</span>
                          <p className="mt-0.5 text-ink-secondary">
                            {act.description}
                          </p>
                        </div>
                        <span className="tabular-nums text-ink-muted">
                          {act.timestamp.slice(0, 16).replace("T", " ")}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          )}

          {activeTab === "comments" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-brand-500" />
                  Incident Comments
                </CardTitle>
                <CardDescription>
                  Responder collaboration notes for {incident.incidentNumber}.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {canComment && (
                  <form
                    onSubmit={(e) => void handleAddComment(e)}
                    className="space-y-3"
                  >
                    <Textarea
                      aria-label="Add incident comment"
                      rows={3}
                      placeholder="Add triage observations, mitigation steps, or handoff notes..."
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                    />
                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        size="sm"
                        loading={commentMutation.isPending}
                        disabled={commentText.trim().length < 2}
                        leftIcon={<Send className="h-3.5 w-3.5" />}
                      >
                        Post Comment
                      </Button>
                    </div>
                  </form>
                )}

                {(commentsQuery.data ?? []).length === 0 ? (
                  <EmptyState
                    icon={<MessageSquare className="h-5 w-5" />}
                    title="No comments yet"
                    description="Post triage updates or investigation findings here."
                  />
                ) : (
                  <div className="space-y-3">
                    {(commentsQuery.data ?? []).map((comment) => (
                      <div
                        key={comment.id}
                        className="rounded-lg border border-surface-border bg-surface-subtle/40 p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Avatar name={comment.authorName} size="xs" />
                            <span className="text-sm font-medium text-ink-primary">
                              {comment.authorName}
                            </span>
                            <UserRoleBadge role={comment.authorRole} />
                          </div>
                          <span className="text-2xs tabular-nums text-ink-muted">
                            {comment.createdAt.slice(0, 16).replace("T", " ")}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-ink-secondary">
                          {comment.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {incident && (
        <IncidentAssignmentModal
          open={assignOpen}
          onClose={() => setAssignOpen(false)}
          incident={incident}
          organizationUsers={usersQuery.data?.items ?? []}
          organizationTeams={teamsQuery.data?.items ?? []}
          loading={assignMutation.isPending}
          onAssign={async (payload) => {
            const updated = await assignMutation.mutateAsync(payload);
            showToast({
              title: "Assignment saved",
              description: `${updated.incidentNumber} assigned to ${updated.assigneeName ?? "Unassigned"}.`,
              variant: "success",
            });
          }}
        />
      )}

      <Modal
        open={resolveOpen}
        onClose={() => setResolveOpen(false)}
        title={`Resolve Incident · ${incident?.incidentNumber ?? ""}`}
        description="Document the root cause and resolution summary before marking this incident Resolved."
        footer={
          <>
            <Button variant="outline" onClick={() => setResolveOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="resolve-incident-form"
              loading={statusMutation.isPending}
            >
              Resolve Incident
            </Button>
          </>
        }
      >
        <form
          id="resolve-incident-form"
          onSubmit={resolveForm.handleSubmit((vals) =>
            void handleResolveSubmit(vals)
          )}
          noValidate
          className="space-y-4"
        >
          <Textarea
            label="Resolution Summary"
            required
            rows={4}
            placeholder="Describe root cause, permanent mitigation, and verification steps..."
            error={resolveForm.formState.errors.resolutionSummary?.message}
            {...resolveForm.register("resolutionSummary")}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmCloseOpen}
        onClose={() => setConfirmCloseOpen(false)}
        loading={statusMutation.isPending}
        variant="warning"
        title="Close resolved incident?"
        description={
          incident
            ? `Mark ${incident.incidentNumber} as Closed? Reopening will require authorized lead action.`
            : ""
        }
        confirmLabel="Close Incident"
        onConfirm={() => {
          setConfirmCloseOpen(false);
          void statusMutation.mutateAsync({ status: "CLOSED" }).then((updated) => {
            showToast({
              title: `${updated.incidentNumber} closed`,
              description: "Incident marked Closed (local mock state).",
              variant: "success",
            });
          });
        }}
      />

      <ConfirmDialog
        open={confirmReopenOpen}
        onClose={() => setConfirmReopenOpen(false)}
        loading={reopenMutation.isPending}
        variant="danger"
        title="Reopen incident?"
        description={
          incident
            ? `Reopen ${incident.incidentNumber} back to Investigating status?`
            : ""
        }
        confirmLabel="Reopen Incident"
        onConfirm={() => {
          setConfirmReopenOpen(false);
          void reopenMutation.mutateAsync().then((updated) => {
            showToast({
              title: `${updated.incidentNumber} reopened`,
              description: "Returned to Investigating (local mock state).",
              variant: "warning",
            });
          });
        }}
      />
    </DashboardLayout>
  );
}
