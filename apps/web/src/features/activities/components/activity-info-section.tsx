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
import type { RefObject } from "react";
import type { TenantMember } from "@/lib/tenant-context";
import {
  ACTIVITY_MODULE_CONFIG,
  ACTIVITY_PRIORITY_OPTIONS,
  ACTIVITY_STATUS_OPTIONS,
  CALL_DIRECTION_OPTIONS,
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

const INPUT_CLASS =
  "h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600";

const SELECT_TRIGGER_CLASS =
  "flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600";

const SELECT_CONTENT_CLASS =
  "max-h-64 min-w-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg";

const SELECT_ITEM_CLASS =
  "flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100";

const LABEL_CLASS = "text-xs font-medium text-slate-700";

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
  const config = ACTIVITY_MODULE_CONFIG[moduleType];

  const ownerOptions = [
    { value: "__none__", label: "Unassigned" },
    ...members.map((member) => ({
      value: member.userId,
      label: member.name,
    })),
  ];
  const accountSelectOptions = [
    { value: "__none__", label: "— None —" },
    ...accountOptions.map((account) => ({
      value: account.id,
      label: account.name,
    })),
  ];
  const contactSelectOptions = [
    { value: "__none__", label: "— None —" },
    ...contactOptions.map((contact) => ({
      value: contact.id,
      label: contact.fullName,
    })),
  ];
  const dealSelectOptions = [
    { value: "__none__", label: "— None —" },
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
    <FieldSet className="rounded-lg border border-slate-200 bg-white p-6">
      <FieldLegend className="mb-4 text-sm font-semibold text-slate-900">
        {config.singular} Information
      </FieldLegend>

      <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
        <div className="space-y-4">
          <Field name="ownerId">
            <FieldLabel className={LABEL_CLASS}>Assigned To</FieldLabel>
            <Select
              items={ownerOptions}
              value={values.ownerId || "__none__"}
              onValueChange={(next) =>
                onChange("ownerId", next === "__none__" || !next ? "" : next)
              }
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className={SELECT_CONTENT_CLASS}>
                {ownerOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className={SELECT_ITEM_CLASS}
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

          <Field name="subject">
            <FieldLabel className={LABEL_CLASS}>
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
                  ? "Quarterly business review"
                  : moduleType === "CALL"
                    ? "Follow-up on renewal terms"
                    : "Follow up on proposal"
              }
              className={INPUT_CLASS}
            />
            <FieldError match="valueMissing" className="text-xs text-red-600">
              {config.subjectLabel} is required.
            </FieldError>
          </Field>

          <Field name="accountId">
            <FieldLabel className={LABEL_CLASS}>Account</FieldLabel>
            <Select
              items={accountSelectOptions}
              value={values.accountId || "__none__"}
              onValueChange={(next) =>
                onChange("accountId", next === "__none__" || !next ? "" : next)
              }
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className={SELECT_CONTENT_CLASS}>
                {accountSelectOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className={SELECT_ITEM_CLASS}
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
            <FieldLabel className={LABEL_CLASS}>Contact</FieldLabel>
            <Select
              items={contactSelectOptions}
              value={values.contactId || "__none__"}
              onValueChange={(next) => handleContactChange(next as string)}
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className={SELECT_CONTENT_CLASS}>
                {contactSelectOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className={SELECT_ITEM_CLASS}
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
            <FieldLabel className={LABEL_CLASS}>Deal</FieldLabel>
            <Select
              items={dealSelectOptions}
              value={values.dealId || "__none__"}
              onValueChange={(next) => handleDealChange(next as string)}
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className={SELECT_CONTENT_CLASS}>
                {dealSelectOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className={SELECT_ITEM_CLASS}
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
        </div>

        <div className="space-y-4">
          <Field name="status">
            <FieldLabel className={LABEL_CLASS}>Status</FieldLabel>
            <Select
              items={ACTIVITY_STATUS_OPTIONS}
              value={values.status}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  onChange("status", next as ActivityStatus);
                }
              }}
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className={SELECT_CONTENT_CLASS}>
                {ACTIVITY_STATUS_OPTIONS.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className={SELECT_ITEM_CLASS}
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
            <FieldLabel className={LABEL_CLASS}>Priority</FieldLabel>
            <Select
              items={ACTIVITY_PRIORITY_OPTIONS}
              value={values.priority}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  onChange("priority", next as ActivityPriority);
                }
              }}
            >
              <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                <SelectValue />
                <ChevronDownIcon
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent className={SELECT_CONTENT_CLASS}>
                {ACTIVITY_PRIORITY_OPTIONS.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className={SELECT_ITEM_CLASS}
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
              <FieldLabel className={LABEL_CLASS}>Due Date</FieldLabel>
              <Input
                type="date"
                value={values.dueAt}
                onValueChange={(value) => onChange("dueAt", value)}
                className={INPUT_CLASS}
              />
            </Field>
          ) : null}

          {moduleType === "MEETING" ? (
            <>
              <Field name="startAt">
                <FieldLabel className={LABEL_CLASS}>Start</FieldLabel>
                <Input
                  type="datetime-local"
                  value={values.startAt}
                  onValueChange={(value) => onChange("startAt", value)}
                  className={INPUT_CLASS}
                />
              </Field>
              <Field name="endAt">
                <FieldLabel className={LABEL_CLASS}>End</FieldLabel>
                <Input
                  type="datetime-local"
                  value={values.endAt}
                  onValueChange={(value) => onChange("endAt", value)}
                  className={INPUT_CLASS}
                />
              </Field>
              <Field name="location">
                <FieldLabel className={LABEL_CLASS}>Location</FieldLabel>
                <Input
                  value={values.location}
                  onValueChange={(value) => onChange("location", value)}
                  placeholder="Google Meet"
                  className={INPUT_CLASS}
                />
              </Field>
            </>
          ) : null}

          {moduleType === "CALL" ? (
            <>
              <Field name="callDirection">
                <FieldLabel className={LABEL_CLASS}>Call Direction</FieldLabel>
                <Select
                  items={CALL_DIRECTION_OPTIONS}
                  value={values.callDirection || "OUTBOUND"}
                  onValueChange={(next) => {
                    if (typeof next === "string" && next) {
                      onChange("callDirection", next as CallDirection);
                    }
                  }}
                >
                  <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                    <SelectValue />
                    <ChevronDownIcon
                      className="h-4 w-4 text-slate-500"
                      aria-hidden="true"
                    />
                  </SelectTrigger>
                  <SelectContent className={SELECT_CONTENT_CLASS}>
                    {CALL_DIRECTION_OPTIONS.map((option) => (
                      <SelectItem
                        key={option.value}
                        value={option.value}
                        className={SELECT_ITEM_CLASS}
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
                <FieldLabel className={LABEL_CLASS}>Call Start</FieldLabel>
                <Input
                  type="datetime-local"
                  value={values.startAt}
                  onValueChange={(value) => onChange("startAt", value)}
                  className={INPUT_CLASS}
                />
              </Field>
              <Field name="durationMinutes">
                <FieldLabel className={LABEL_CLASS}>
                  Duration (minutes)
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
                      className={INPUT_CLASS}
                    />
                  </NumberInputGroup>
                </NumberInput>
              </Field>
              <Field name="callResult">
                <FieldLabel className={LABEL_CLASS}>Call Result</FieldLabel>
                <Input
                  value={values.callResult}
                  onValueChange={(value) => onChange("callResult", value)}
                  placeholder="Connected, voicemail, callback…"
                  className={INPUT_CLASS}
                />
              </Field>
            </>
          ) : null}
        </div>
      </div>
    </FieldSet>
  );
}
