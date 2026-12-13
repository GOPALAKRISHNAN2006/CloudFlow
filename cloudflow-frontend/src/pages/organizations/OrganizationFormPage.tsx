import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";

import { ApiClientError } from "@/api/client";
import {
  Button,
  Card,
  CardContent,
  Input,
  LoadingIndicator,
  Select,
  Textarea,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import {
  organizationFormSchema,
  toOrganizationSlug,
  type OrganizationFormValues,
} from "@/schemas/organization.schema";
import { organizationService } from "@/services/organization.service";

export function OrganizationFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const orgId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [slugTouched, setSlugTouched] = useState(isEdit);

  const existingQuery = useQuery({
    queryKey: ["organizations", "detail", orgId],
    queryFn: () => organizationService.getOrganization(orgId),
    enabled: isEdit && Number.isFinite(orgId) && orgId > 0,
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm<OrganizationFormValues>({
    resolver: zodResolver(organizationFormSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      contactEmail: "",
      status: "Active",
    },
  });

  const nameValue = watch("name");

  useEffect(() => {
    if (!isEdit && !slugTouched) {
      setValue("slug", toOrganizationSlug(nameValue ?? ""), {
        shouldValidate: false,
      });
    }
  }, [isEdit, nameValue, setValue, slugTouched]);

  useEffect(() => {
    if (isEdit && existingQuery.data) {
      reset({
        name: existingQuery.data.name,
        slug: existingQuery.data.slug,
        description: existingQuery.data.description,
        contactEmail: existingQuery.data.contactEmail,
        status: existingQuery.data.status,
      });
    }
  }, [existingQuery.data, isEdit, reset]);

  const saveMutation = useMutation({
    mutationFn: (values: OrganizationFormValues) =>
      isEdit
        ? organizationService.updateOrganization(orgId, values)
        : organizationService.createOrganization(values),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ["organizations"] });
      showToast({
        title: isEdit ? "Organization updated" : "Organization created",
        description: `${saved.name} (${saved.slug}) saved in local mock state.`,
        variant: "success",
      });
      navigate(`/organizations/${saved.id}`);
    },
    onError: (err) => {
      if (err instanceof ApiClientError && err.code === "DUPLICATE_SLUG") {
        setError("slug", { type: "manual", message: err.message });
        return;
      }
      showToast({
        title: "Could not save organization",
        description: err instanceof Error ? err.message : "Unexpected error.",
        variant: "danger",
      });
    },
  });

  const onSubmit = (values: OrganizationFormValues) => {
    saveMutation.mutate(values);
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Platform", href: "/dashboard" },
        { label: "Organizations", href: "/organizations" },
        { label: isEdit ? "Edit Organization" : "New Organization" },
      ]}
    >
      <PageHeader
        title={isEdit ? "Edit Organization" : "Create Organization"}
        description={
          isEdit
            ? "Update organization profile, contact email, and tenant status."
            : "Provision a new multi-tenant organization workspace."
        }
        actions={
          <Button
            variant="outline"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate("/organizations")}
          >
            Back
          </Button>
        }
      />

      {isEdit && existingQuery.isLoading ? (
        <LoadingIndicator label="Loading organization..." fullHeight />
      ) : isEdit && existingQuery.isError ? (
        <Card className="p-6 text-center">
          <p className="text-sm text-status-danger-text">
            Organization record could not be found.
          </p>
        </Card>
      ) : (
        <Card className="max-w-2xl">
          <CardContent className="pt-6">
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-4"
            >
              <Input
                label="Organization Name"
                required
                placeholder="e.g., Acme Cloud Corp"
                error={errors.name?.message}
                {...register("name")}
              />

              <Input
                label="Unique Organization Slug"
                required
                placeholder="e.g., acme-cloud"
                helperText="Lowercase letters, numbers, and hyphens only."
                error={errors.slug?.message}
                {...register("slug", {
                  onChange: () => setSlugTouched(true),
                })}
              />

              <Input
                label="Contact Email"
                type="email"
                required
                placeholder="ops@company.com"
                error={errors.contactEmail?.message}
                {...register("contactEmail")}
              />

              <Select
                label="Status"
                required
                options={[
                  { value: "Active", label: "Active" },
                  { value: "Pending", label: "Pending" },
                  { value: "Suspended", label: "Suspended" },
                ]}
                error={errors.status?.message}
                {...register("status")}
              />

              <Textarea
                label="Description"
                placeholder="Summarize the organization's operational scope..."
                rows={3}
                error={errors.description?.message}
                {...register("description")}
              />

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={() => navigate("/organizations")}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={saveMutation.isPending}
                  leftIcon={<Save className="h-4 w-4" />}
                >
                  {isEdit ? "Save Changes" : "Create Organization"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
}
