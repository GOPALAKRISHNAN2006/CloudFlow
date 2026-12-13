import { ArrowLeft, BellRing, Pencil, Timer } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LoadingIndicator,
} from "@/components/common";
import { EscalationPolicyBadge } from "@/components/escalations/EscalationPolicyBadge";
import { EscalationTimeline } from "@/components/escalations/EscalationTimeline";
import { PageHeader } from "@/components/layout";
import {
  useEscalationActor,
  useEscalationHistory,
  useEscalationPolicy,
} from "@/hooks/useEscalations";
import { useSlaPolicies } from "@/hooks/useSla";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { canManageEscalationPolicies } from "@/mocks/escalationMock";
import { ESCALATION_DATA_MODE } from "@/services/escalation.service";
import {
  ESCALATION_TARGET_LABELS,
  ESCALATION_TRIGGER_LABELS,
} from "@/types/escalation.types";

export function EscalationPolicyDetailsPage() {
  const { policyId } = useParams();
  const numericId = Number(policyId);
  const navigate = useNavigate();
  const actor = useEscalationActor();
  const canManage = canManageEscalationPolicies(actor);

  const policyQuery = useEscalationPolicy(numericId);
  const slaPoliciesQuery = useSlaPolicies({ pageSize: 50 });
  const historyQuery = useEscalationHistory({ policyId: numericId });

  const policy = policyQuery.data;
  const linkedSlaPolicies = (slaPoliciesQuery.data?.items ?? []).filter(
    (s) => policy && s.escalationPolicyId === policy.id
  );

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Escalation Policies", href: "/escalation-policies" },
        { label: policy ? policy.name : "Policy Details" },
      ]}
    >
      {policyQuery.isLoading ? (
        <LoadingIndicator label="Loading escalation policy..." fullHeight />
      ) : policyQuery.isError || !policy ? (
        <Card className="p-8 text-center">
          <p className="font-semibold text-status-danger-text">
            Escalation policy unavailable
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => navigate("/escalation-policies")}
          >
            Back to Escalation Policies
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={policy.name}
            description={`${policy.organizationName} · Updated ${policy.updatedAt}`}
            badge={
              <div className="flex flex-wrap items-center gap-2">
                <EscalationPolicyBadge status={policy.status} size="md" />
                <Badge
                  variant={
                    ESCALATION_DATA_MODE === "mock" ? "warning" : "success"
                  }
                  dot
                >
                  {ESCALATION_DATA_MODE === "mock" ? "Mock mode" : "Live API"}
                </Badge>
              </div>
            }
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => navigate("/escalation-policies")}
                >
                  All Escalation Policies
                </Button>
                {canManage && (
                  <Button
                    leftIcon={<Pencil className="h-4 w-4" />}
                    onClick={() =>
                      navigate(`/escalation-policies/${policy.id}/edit`)
                    }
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
                <CardTitle className="flex items-center gap-2 text-sm">
                  <BellRing className="h-4 w-4 text-brand-500" />
                  Configured Escalation Levels ({policy.levels.length})
                </CardTitle>
                <CardDescription>{policy.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {policy.levels.map((lvl) => (
                  <div
                    key={lvl.id}
                    className="rounded-lg border border-surface-border bg-surface-subtle/40 p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-bold text-brand-600">
                        Level {lvl.levelNumber}
                      </span>
                      <Badge variant="neutral" size="sm">
                        Threshold {lvl.triggerThresholdPercentage}%
                      </Badge>
                    </div>
                    <p className="mt-1 font-semibold text-ink-primary">
                      {ESCALATION_TRIGGER_LABELS[lvl.triggerCondition]}
                    </p>
                    <p className="mt-0.5 text-ink-secondary">
                      Target: {ESCALATION_TARGET_LABELS[lvl.targetType]}
                    </p>
                    <p className="mt-1 text-ink-muted">
                      {lvl.notificationDescription}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Timer className="h-4 w-4 text-brand-500" />
                  Associated SLA Policies ({linkedSlaPolicies.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {linkedSlaPolicies.length === 0 ? (
                  <p className="text-xs text-ink-muted">
                    No SLA policies currently reference this escalation chain.
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {linkedSlaPolicies.map((sla) => (
                      <li
                        key={sla.id}
                        className="flex items-center justify-between rounded border border-surface-border px-3 py-2"
                      >
                        <Link
                          to={`/sla/${sla.id}`}
                          className="font-medium text-brand-600 hover:underline"
                        >
                          {sla.name}
                        </Link>
                        <Badge
                          variant={sla.status === "ACTIVE" ? "success" : "neutral"}
                          size="sm"
                        >
                          {sla.status}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                Simulated Escalation History
              </CardTitle>
              <CardDescription>
                Recorded once per incident, escalation policy, and level in mock memory.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <EscalationTimeline events={historyQuery.data ?? []} />
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}
