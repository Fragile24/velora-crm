"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  CRM_FORM_ALERT_CLASS,
  CRM_FORM_BAR_CLASS,
  CRM_FORM_BAR_INNER_CLASS,
  CRM_FORM_BODY_CLASS,
  CRM_FORM_BTN_OUTLINE_CLASS,
  CRM_FORM_BTN_PRIMARY_CLASS,
  CRM_FORM_BTN_SECONDARY_CLASS,
  CRM_FORM_SUBTITLE_CLASS,
  CRM_FORM_TITLE_CLASS,
} from "@/components/crm/form-styles";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";
import {
  createActivity,
  listAccountOptions,
  listContactOptions,
  listDealOptions,
  updateActivity,
} from "../activities.api";
import {
  activityToFormValues,
  createEmptyActivityForm,
  getLocalizedActivityModuleConfig,
} from "../activities.constants";
import type {
  AccountOption,
  ActivityFormValues,
  ActivityModuleType,
  ActivityRecord,
  ContactOption,
  DealOption,
} from "../activities.types";
import { ActivityDescriptionSection } from "./activity-description-section";
import { ActivityInfoSection } from "./activity-info-section";

interface ActivityFormProps {
  moduleType: ActivityModuleType;
  mode: "create" | "edit";
  initialActivity?: ActivityRecord;
}

export function ActivityForm({
  moduleType,
  mode,
  initialActivity,
}: ActivityFormProps) {
  const router = useRouter();
  const { tenantSlug, members } = useTenant();
  const { tr, locale } = useI18n();
  const config = useMemo(
    () => getLocalizedActivityModuleConfig(moduleType, locale),
    [moduleType, locale],
  );
  const formRef = useRef<HTMLFormElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const intentRef = useRef<"save" | "save-and-new">("save");

  const defaultOwnerId = initialActivity?.ownerId ?? members[0]?.userId ?? "";

  const [values, setValues] = useState<ActivityFormValues>(() =>
    initialActivity
      ? activityToFormValues(initialActivity, moduleType)
      : { ...createEmptyActivityForm(moduleType), ownerId: defaultOwnerId },
  );
  const [accountOptions, setAccountOptions] = useState<AccountOption[]>(() =>
    initialActivity?.account ? [initialActivity.account] : [],
  );
  const [contactOptions, setContactOptions] = useState<ContactOption[]>(() =>
    initialActivity?.contact
      ? [
          {
            id: initialActivity.contact.id,
            fullName: initialActivity.contact.fullName,
            accountId: initialActivity.accountId,
            accountName: initialActivity.accountName,
          },
        ]
      : [],
  );
  const [dealOptions, setDealOptions] = useState<DealOption[]>(() =>
    initialActivity?.deal
      ? [
          {
            id: initialActivity.deal.id,
            title: initialActivity.deal.title,
            accountId: initialActivity.accountId,
          },
        ]
      : [],
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.allSettled([
      listAccountOptions(tenantSlug, controller.signal),
      listContactOptions(tenantSlug, controller.signal),
      listDealOptions(tenantSlug, controller.signal),
    ]).then(([accountsResult, contactsResult, dealsResult]) => {
      if (controller.signal.aborted) return;
      if (accountsResult.status === "fulfilled") {
        const accounts = accountsResult.value;
        setAccountOptions((current) => {
          const merged = new Map(
            accounts.map((account) => [account.id, account] as const),
          );
          for (const account of current) {
            if (!merged.has(account.id)) merged.set(account.id, account);
          }
          return [...merged.values()];
        });
      }
      if (contactsResult.status === "fulfilled") {
        const contacts = contactsResult.value;
        setContactOptions((current) => {
          const merged = new Map(
            contacts.map((contact) => [contact.id, contact] as const),
          );
          for (const contact of current) {
            if (!merged.has(contact.id)) merged.set(contact.id, contact);
          }
          return [...merged.values()];
        });
      }
      if (dealsResult.status === "fulfilled") {
        const deals = dealsResult.value;
        setDealOptions((current) => {
          const merged = new Map(
            deals.map((deal) => [deal.id, deal] as const),
          );
          for (const deal of current) {
            if (!merged.has(deal.id)) merged.set(deal.id, deal);
          }
          return [...merged.values()];
        });
      }
    });
    return () => controller.abort();
  }, [tenantSlug]);

  const handleFieldChange = <K extends keyof ActivityFormValues>(
    field: K,
    value: ActivityFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    if (
      moduleType === "MEETING" &&
      values.startAt &&
      values.endAt &&
      new Date(values.endAt).getTime() <= new Date(values.startAt).getTime()
    ) {
      setSubmitError(
        tr(
          "Meeting end time must be after the start time.",
          "Thời gian kết thúc cuộc họp phải sau thời gian bắt đầu.",
        ),
      );
      return;
    }

    setSubmitError(null);
    setSubmitting(true);
    const intent = intentRef.current;

    try {
      if (mode === "edit" && initialActivity) {
        const updated = await updateActivity(
          moduleType,
          initialActivity.id,
          values,
          tenantSlug,
        );
        toast.success(
          tr(
            `Updated ${config.singular.toLowerCase()} ${updated.subject}`,
            `Đã cập nhật ${config.singular.toLowerCase()} ${updated.subject}`,
          ),
        );
        if (intent === "save-and-new") {
          router.push(`${config.basePath}/new`);
        } else {
          router.push(`${config.basePath}/${updated.id}`);
        }
      } else {
        const created = await createActivity(moduleType, values, tenantSlug);
        toast.success(
          tr(
            `Created ${config.singular.toLowerCase()} ${created.subject}`,
            `Đã tạo ${config.singular.toLowerCase()} ${created.subject}`,
          ),
        );
        if (intent === "save-and-new") {
          setValues({
            ...createEmptyActivityForm(moduleType),
            ownerId: values.ownerId || defaultOwnerId,
          });
          subjectRef.current?.focus();
        } else {
          router.push(config.basePath);
        }
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : tr("Failed to save record", "Không thể lưu bản ghi");
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const triggerSubmit = (intent: "save" | "save-and-new") => {
    intentRef.current = intent;
    formRef.current?.requestSubmit();
  };

  const handleCancel = () => {
    if (mode === "edit" && initialActivity) {
      router.push(`${config.basePath}/${initialActivity.id}`);
      return;
    }
    router.push(config.basePath);
  };

  return (
    <form
      ref={formRef}
      method="POST"
      onSubmit={handleSubmit}
      aria-labelledby="activity-form-heading"
      className="flex flex-1 flex-col"
    >
      <div className={CRM_FORM_BAR_CLASS}>
        <div className={CRM_FORM_BAR_INNER_CLASS}>
          <div>
            <h1 id="activity-form-heading" className={CRM_FORM_TITLE_CLASS}>
              {mode === "edit"
                ? tr(
                    `Edit ${config.singular}${
                      initialActivity ? ` — ${initialActivity.subject}` : ""
                    }`,
                    `Chỉnh sửa ${config.singular.toLowerCase()}${
                      initialActivity ? ` — ${initialActivity.subject}` : ""
                    }`,
                  )
                : tr(
                    `Create ${config.singular}`,
                    `Tạo ${config.singular.toLowerCase()}`,
                  )}
            </h1>
            <p className={CRM_FORM_SUBTITLE_CLASS}>
              {tr("Fields marked with", "Các trường đánh dấu")}{" "}
              <span className="text-red-600">*</span>{" "}
              {tr("are required.", "là bắt buộc.")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              disabled={submitting}
              onClick={handleCancel}
              className={CRM_FORM_BTN_SECONDARY_CLASS}
            >
              {tr("Cancel", "Hủy")}
            </Button>

            <Button
              type="button"
              disabled={submitting}
              focusableWhenDisabled
              onClick={() => triggerSubmit("save-and-new")}
              className={CRM_FORM_BTN_OUTLINE_CLASS}
            >
              {tr("Save and New", "Lưu và tạo mới")}
            </Button>

            <Button
              type="submit"
              disabled={submitting}
              focusableWhenDisabled
              onClick={() => {
                intentRef.current = "save";
              }}
              className={CRM_FORM_BTN_PRIMARY_CLASS}
            >
              {submitting ? tr("Saving…", "Đang lưu…") : tr("Save", "Lưu")}
            </Button>
          </div>
        </div>
      </div>

      <div className={CRM_FORM_BODY_CLASS}>
        {submitError ? (
          <div role="alert" className={CRM_FORM_ALERT_CLASS}>
            {submitError}
          </div>
        ) : null}

        <ActivityInfoSection
          moduleType={moduleType}
          values={values}
          members={members}
          accountOptions={accountOptions}
          contactOptions={contactOptions}
          dealOptions={dealOptions}
          onChange={handleFieldChange}
          subjectRef={subjectRef}
        />

        <ActivityDescriptionSection
          values={values}
          onChange={handleFieldChange}
        />
      </div>
    </form>
  );
}
