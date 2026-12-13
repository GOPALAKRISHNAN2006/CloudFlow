import { ArrowLeft, ShieldAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button, Card, CardContent, CardHeader, CardTitle } from "@/components/common";
import { FileUploadZone } from "@/components/files/FileUploadZone";
import { PageHeader } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { ROLES } from "@/types/roles";

export function FileUploadPage() {
  const navigate = useNavigate();
  const { role, organization } = useAuth();
  const forbidden = role === ROLES.SUPER_ADMIN || organization.id === null;

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Files & Attachments", href: "/files" },
        { label: "Upload Files" },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title="Upload Files"
          description="Validate and attach documents, screenshots, or diagnostic archives to your tenant workspace."
          actions={
            <Button
              variant="outline"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate("/files")}
            >
              Back to Files
            </Button>
          }
        />

        {forbidden ? (
          <Card className="p-8 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-text">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-ink-primary">
              HTTP 403 · Access Denied
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Uploading tenant attachments requires an organization-scoped account.
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => navigate("/files")}
            >
              Return to Files
            </Button>
          </Card>
        ) : (
          <Card className="max-w-3xl">
            <CardHeader>
              <CardTitle className="text-sm">Simulated File Uploader</CardTitle>
            </CardHeader>
            <CardContent>
              <FileUploadZone
                onUploaded={(_files, hasFailures) => {
                  if (!hasFailures) navigate("/files");
                }}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
