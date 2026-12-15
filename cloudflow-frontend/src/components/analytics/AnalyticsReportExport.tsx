import { Download, FileSpreadsheet } from "lucide-react";
import { useState } from "react";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Select,
} from "@/components/common";
import { useGenerateAnalyticsReport } from "@/hooks/useAnalytics";
import { useToast } from "@/hooks/useToast";
import {
  ANALYTICS_REPORT_LABELS,
  type AnalyticsQueryParams,
  type AnalyticsReportType,
} from "@/types/analytics.types";
import { buildCsvContent, triggerCsvDownload } from "@/utils/csvExport";

export function AnalyticsReportExport({
  queryParams,
  isPersonalOnly,
}: {
  queryParams: AnalyticsQueryParams;
  isPersonalOnly: boolean;
}) {
  const { showToast } = useToast();
  const reportMutation = useGenerateAnalyticsReport();

  const allowedTypes: AnalyticsReportType[] = isPersonalOnly
    ? ["TASK_SUMMARY", "TEAM_WORKLOAD"]
    : [
        "TASK_SUMMARY",
        "PROJECT_PERFORMANCE",
        "INCIDENT_REPORT",
        "SLA_REPORT",
        "TEAM_WORKLOAD",
      ];

  const [selectedReport, setSelectedReport] = useState<AnalyticsReportType>(
    allowedTypes[0]!
  );

  const reportOptions = allowedTypes.map((type) => ({
    value: type,
    label:
      isPersonalOnly && type === "TEAM_WORKLOAD"
        ? "Personal Workload Report"
        : ANALYTICS_REPORT_LABELS[type],
  }));

  const handleExportCsv = async () => {
    try {
      const report = await reportMutation.mutateAsync({
        reportType: selectedReport,
        params: queryParams,
      });
      const csv = buildCsvContent(report.headers, report.rows);
      triggerCsvDownload(report.filename, csv);
      showToast({
        title: "CSV export ready",
        description: `Downloaded ${report.rows.length} row(s) from ${report.title} (simulated mock export).`,
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "Export failed",
        description:
          err instanceof Error
            ? err.message
            : "Could not generate report for your current scope.",
        variant: "danger",
      });
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0">
        <div>
          <div className="flex items-center gap-2">
            <FileSpreadsheet
              className="h-4 w-4 text-brand-600"
              aria-hidden="true"
            />
            <CardTitle className="text-sm">Reports & CSV Export</CardTitle>
            <Badge variant="warning">Mock export</Badge>
          </div>
          <CardDescription className="mt-1">
            Client-side CSV export respects your active filters and tenant
            authorization. Records come from frontend mock stores, not live RDS
            production queries.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-72">
          <Select
            label="Report Type"
            aria-label="Report Type"
            options={reportOptions}
            value={selectedReport}
            onChange={(e) =>
              setSelectedReport(e.target.value as AnalyticsReportType)
            }
          />
        </div>
        <Button
          leftIcon={<Download className="h-4 w-4" />}
          loading={reportMutation.isPending}
          onClick={() => void handleExportCsv()}
        >
          Export CSV
        </Button>
      </CardContent>
    </Card>
  );
}
