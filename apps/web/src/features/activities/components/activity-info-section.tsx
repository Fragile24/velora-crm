"use client";

import {
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  NumberInput,
  NumberInputControl,
  NumberInputGroup,
} from "@ui-sdk/react/number-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useMemo, type RefObject } from "react";
import {
  CRM_FORM_ERROR_CLASS,
  CRM_FORM_GRID_CLASS,
  CRM_FORM_INPUT_CLASS,
  CRM_FORM_LABEL_CLASS,
  CRM_FORM_LEGEND_CLASS,
  CRM_FORM_SECTION_CLASS,
  CRM_FORM_SELECT_CONTENT_CLASS,
  CRM_FORM_SELECT_ITEM_CLASS,
  CRM_FORM_SELECT_TRIGGER_CLASS,
} from "@/components/crm/form-styles";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { TenantMember } from "@/lib/tenant-context";
import {
  getLocalizedActivityModuleConfig,
  getLocalizedActivityPriorityOptions,
  getLocalizedActivityStatusOptions,
  getLocalizedCallDirectionOptions,
} from "../activities.constants";
import type {
  AccountOption,
  ActivityFormValues,
  ActivityModuleType,
  ActivityPriority,
  ActivityStatus,
  CallDirection,
  ContactOption,
  DealOption,
} from "../activities.types";

interface ActivityInfoSectionProps {
  moduleType: ActivityModuleType;
  values: ActivityFormValues;
  members: TenantMember[];
  accountOptions: AccountOption[];
  contactOptions: ContactOption[];
  dealOptions: DealOption[];
  onChange: <K extends keyof ActivityFormValues>(
    field: K,
    value: ActivityFormValues[K],
  ) => void;
  subjectRef?: RefObject<HTMLInputElement | null>;
}

export function ActivityInfoSection({
  moduleType,
  values,
  members,
  accountOptions,
  contactOptions,
  dealOptions,
  onChange,
  subjectRef,
}: ActivityInfoSectionProps) {
  const { tr, locale } = useI18n();
  const config = useMemo(
    () => getLocalizedActivityModuleConfig(moduleType, locale),
    [moduleType, locale],
  );
  const statusOptions = useMemo(
    () => getLocalizedActivityStatusOptions(locale),
    [locale],
  );
  const priorityOptions = useMemo(
    () => getLocalizedActivityPriorityOptions(locale),
    [locale],
  );
  const callDirectionOptions = useMemo(
    () => getLocalizedCallDirectionOptions(locale),
    [locale],
  );

  const noneLabel = tr("— None —", "— Không chọn —");
  const ownerOptions = [
    { value: "__none__", label: tr("Unassigned", "Chưa phân công") },
    ...members.map((member) => ({
      value: member.userId,
      label: member.name,
    })),
  ];
  const accountSelectOptions = [
    { value: "__none__", label: noneLabel },
    ...accountOptions.map((account) => ({
      value: account.id,
      label: account.name,
    })),
  ];
  const contactSelectOptions = [
    { value: "__none__", label: noneLabel },
    ...contactOptions.map((contact) => ({
      value: contact.id,
      label: contact.fullName,
    })),
  ];
  const dealSelectOptions = [
    { value: "__none__", label: noneLabel },
    ...dealOptions.map((deal) => ({
      value: deal.id,
      label: deal.title,
    })),
  ];

  const handleContactChange = (next: string) => {
    const contactId = next === "__none__" || !next ? "" : next;
    onChange("contactId", contactId);
    const contact = contactOptions.find((item) => item.id === contactId);
    if (contact?.accountId) {
      onChange("accountId", contact.accountId);
    }
  };

  const handleDealChange = (next: string) => {
    const dealId = next === "__none__" || !next ? "" : next;
    onChange("dealId", dealId);
    const deal = dealOptions.find((item) => item.id === dealId);
    if (deal?.accountId && !values.accountId) {
      onChange("accountId", deal.accountId);
    }
  };

  return (
    <FieldSet className={CRM_FORM_SECTION_CLASS}>
      <FieldLegend className={CRM_FORM_LEGEND_CLASS}>
        {tr(
          `${config.singular} Information`,
          `Thông tin ${config.singular.toLowerCase()}`,
        )}
      </FieldLegend>

      <div className={CRM_FORM_GRID_CLASS}>
        <Field name="subject">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {config.subjectLabel}{" "}
            <span className="text-red-600" aria-hidden="true">
              *
            </span>
          </FieldLabel>
          <Input
            ref={subjectRef}
            required
            value={values.subject}
            onValueChange={(value) => onChange("subject", value)}
            placeholder={
              moduleType === "MEETING"
                ? tr("Quarterly business review", "Đánh giá kinh doanh theo quý")
                : moduleType === "CALL"
                  ? tr(
                      "Follow-up on renewal terms",
                      "Trao đổi về điều khoản gia hạn",
                    )
                  : tr("Follow up on proposal", "Theo dõi báo giá")
            }
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            {tr(
              `${config.subjectLabel} is required.`,
              `Vui lòng nhập ${config.subjectLabel.toLowerCase()}.`,
            )}
          </FieldError>
        </Field>

        <Field name="ownerId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Assigned To", "Người phụ trách")}
          </FieldLabel>
          <Select
            items={ownerOptions}
            value={values.ownerId || "__none__"}
            onValueChange={(next) =>
              onChange("ownerId", next === "__none__" || !next ? "" : next)
            }
          >
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon
                className="h-5 w-5 text-slate-500"
                aria-hidden="true"
              />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {ownerOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
                >
                  {option.label}
                  <SelectItemIndicator>
                    <CheckIcon
                      className="h-4 w-4 text-blue-700"
                      aria-hidden="true"
                    />
                  </SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field name="status">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Status", "Trạng thái")}
          </FieldLabel>
          <Select
            items={statusOptions}
            value={values.status}
            onValueChange={(next) => {
              if (typeof next === "string" && next) {
                onChange("status", next as ActivityStatus);
              }
            }}
          >
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon
                className="h-5 w-5 text-slate-500"
                aria-hidden="true"
              />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {statusOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
                >
                  {option.label}
                  <SelectItemIndicator>
                    <CheckIcon
                      className="h-4 w-4 text-blue-700"
                      aria-hidden="true"
                    />
                  </SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field name="priority">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Priority", "Mức ưu tiên")}
          </FieldLabel>
          <Select
            items={priorityOptions}
            value={values.priority}
            onValueChange={(next) => {
              if (typeof next === "string" && next) {
                onChange("priority", next as ActivityPriority);
              }
            }}
          >
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon
                className="h-5 w-5 text-slate-500"
                aria-hidden="true"
              />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {priorityOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
                >
                  {option.label}
                  <SelectItemIndicator>
                    <CheckIcon
                      className="h-4 w-4 text-blue-700"
                      aria-hidden="true"
                    />
                  </SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field name="accountId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Account", "Công ty")}
          </FieldLabel>
          <Select
            items={accountSelectOptions}
            value={values.accountId || "__none__"}
            onValueChange={(next) =>
              onChange("accountId", next === "__none__" || !next ? "" : next)
            }
          >
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon
                className="h-5 w-5 text-slate-500"
                aria-hidden="true"
              />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {accountSelectOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
                >
                  {option.label}
                  <SelectItemIndicator>
                    <CheckIcon
                      className="h-4 w-4 text-blue-700"
                      aria-hidden="true"
                    />
                  </SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field name="contactId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Contact", "Liên hệ")}
          </FieldLabel>
          <Select
            items={contactSelectOptions}
            value={values.contactId || "__none__"}
            onValueChange={(next) => handleContactChange(next as string)}
          >
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon
                className="h-5 w-5 text-slate-500"
                aria-hidden="true"
              />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {contactSelectOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
                >
                  {option.label}
                  <SelectItemIndicator>
                    <CheckIcon
                      className="h-4 w-4 text-blue-700"
                      aria-hidden="true"
                    />
                  </SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field name="dealId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>
            {tr("Deal", "Cơ hội")}
          </FieldLabel>
          <Select
            items={dealSelectOptions}
            value={values.dealId || "__none__"}
            onValueChange={(next) => handleDealChange(next as string)}
          >
            <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
              <SelectValue />
              <ChevronDownIcon
                className="h-5 w-5 text-slate-500"
                aria-hidden="true"
              />
            </SelectTrigger>
            <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
              {dealSelectOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={CRM_FORM_SELECT_ITEM_CLASS}
                >
                  {option.label}
                  <SelectItemIndicator>
                    <CheckIcon
                      className="h-4 w-4 text-blue-700"
                      aria-hidden="true"
                    />
                  </SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        {moduleType === "TASK" ? (
          <Field name="dueAt">
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>
              {tr("Due Date", "Hạn hoàn thành")}
            </FieldLabel>
            <Input
              type="date"
              value={values.dueAt}
              onValueChange={(value) => onChange("dueAt", value)}
              className={CRM_FORM_INPUT_CLASS}
            />
          </Field>
        ) : null}

        {moduleType === "MEETING" ? (
          <>
            <Field name="startAt">
              <FieldLabel className={CRM_FORM_LABEL_CLASS}>
                {tr("Start", "Bắt đầu")}
              </FieldLabel>
              <Input
                type="datetime-local"
                value={values.startAt}
                onValueChange={(value) => onChange("startAt", value)}
                className={CRM_FORM_INPUT_CLASS}
              />
            </Field>
            <Field name="endAt">
              <FieldLabel className={CRM_FORM_LABEL_CLASS}>
                {tr("End", "Kết thúc")}
              </FieldLabel>
              <Input
                type="datetime-local"
                value={values.endAt}
                onValueChange={(value) => onChange("endAt", value)}
                className={CRM_FORM_INPUT_CLASS}
              />
            </Field>
            <Field name="location">
              <FieldLabel className={CRM_FORM_LABEL_CLASS}>
                {tr("Location", "Địa điểm")}
              </FieldLabel>
              <Input
                value={values.location}
                onValueChange={(value) => onChange("location", value)}
                placeholder={tr("Google Meet", "Google Meet / Phòng họp")}
                className={CRM_FORM_INPUT_CLASS}
              />
            </Field>
          </>
        ) : null}

        {moduleType === "CALL" ? (
          <>
            <Field name="callDirection">
              <FieldLabel className={CRM_FORM_LABEL_CLASS}>
                {tr("Call Direction", "Hướng gọi")}
              </FieldLabel>
              <Select
                items={callDirectionOptions}
                value={values.callDirection || "OUTBOUND"}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) {
                    onChange("callDirection", next as CallDirection);
                  }
                }}
              >
                <SelectTrigger className={CRM_FORM_SELECT_TRIGGER_CLASS}>
                  <SelectValue />
                  <ChevronDownIcon
                    className="h-5 w-5 text-slate-500"
                    aria-hidden="true"
                  />
                </SelectTrigger>
                <SelectContent className={CRM_FORM_SELECT_CONTENT_CLASS}>
                  {callDirectionOptions.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                      className={CRM_FORM_SELECT_ITEM_CLASS}
                    >
                      {option.label}
                      <SelectItemIndicator>
                        <CheckIcon
                          className="h-4 w-4 text-blue-700"
                          aria-hidden="true"
                        />
                      </SelectItemIndicator>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field name="startAt">
              <FieldLabel className={CRM_FORM_LABEL_CLASS}>
                {tr("Call Start", "Thời điểm gọi")}
              </FieldLabel>
              <Input
                type="datetime-local"
                value={values.startAt}
                onValueChange={(value) => onChange("startAt", value)}
                className={CRM_FORM_INPUT_CLASS}
              />
            </Field>
            <Field name="durationMinutes">
              <FieldLabel className={CRM_FORM_LABEL_CLASS}>
                {tr("Duration (minutes)", "Thời lượng (phút)")}
              </FieldLabel>
              <NumberInput
                value={values.durationMinutes}
                onValueChange={(next) => onChange("durationMinutes", next)}
                min={0}
                step={1}
              >
                <NumberInputGroup className="w-full">
                  <NumberInputControl
                    placeholder="0"
                    className={CRM_FORM_INPUT_CLASS}
                  />
                </NumberInputGroup>
              </NumberInput>
            </Field>
            <Field name="callResult">
              <FieldLabel className={CRM_FORM_LABEL_CLASS}>
                {tr("Call Result", "Kết quả cuộc gọi")}
              </FieldLabel>
              <Input
                value={values.callResult}
                onValueChange={(value) => onChange("callResult", value)}
                placeholder={tr(
                  "Connected, voicemail, callback…",
                  "Đã kết nối, hộp thư thoại, gọi lại…",
                )}
                className={CRM_FORM_INPUT_CLASS}
              />
            </Field>
          </>
        ) : null}
      </div>
    </FieldSet>
  );
}
