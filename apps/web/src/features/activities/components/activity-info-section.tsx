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
    <FieldSet className={CRM_FORM_SECTION_CLASS}>
      <FieldLegend className={CRM_FORM_LEGEND_CLASS}>
        {config.singular} Information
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
                ? "Quarterly business review"
                : moduleType === "CALL"
                  ? "Follow-up on renewal terms"
                  : "Follow up on proposal"
            }
            className={CRM_FORM_INPUT_CLASS}
          />
          <FieldError match="valueMissing" className={CRM_FORM_ERROR_CLASS}>
            {config.subjectLabel} is required.
          </FieldError>
        </Field>

        <Field name="ownerId">
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Assigned To</FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Status</FieldLabel>
          <Select
            items={ACTIVITY_STATUS_OPTIONS}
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
              {ACTIVITY_STATUS_OPTIONS.map((option) => (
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Priority</FieldLabel>
          <Select
            items={ACTIVITY_PRIORITY_OPTIONS}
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
              {ACTIVITY_PRIORITY_OPTIONS.map((option) => (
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Account</FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Contact</FieldLabel>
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
          <FieldLabel className={CRM_FORM_LABEL_CLASS}>Deal</FieldLabel>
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
            <FieldLabel className={CRM_FORM_LABEL_CLASS}>Due Date</FieldLabel>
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
              <FieldLabel className={CRM_FORM_LABEL_CLASS}>Start</FieldLabel>
              <Input
                type="datetime-local"
                value={values.startAt}
                onValueChange={(value) => onChange("startAt", value)}
                className={CRM_FORM_INPUT_CLASS}
              />
            </Field>
            <Field name="endAt">
              <FieldLabel className={CRM_FORM_LABEL_CLASS}>End</FieldLabel>
              <Input
                type="datetime-local"
                value={values.endAt}
                onValueChange={(value) => onChange("endAt", value)}
                className={CRM_FORM_INPUT_CLASS}
              />
            </Field>
            <Field name="location">
              <FieldLabel className={CRM_FORM_LABEL_CLASS}>Location</FieldLabel>
              <Input
                value={values.location}
                onValueChange={(value) => onChange("location", value)}
                placeholder="Google Meet"
                className={CRM_FORM_INPUT_CLASS}
              />
            </Field>
          </>
        ) : null}

        {moduleType === "CALL" ? (
          <>
            <Field name="callDirection">
              <FieldLabel className={CRM_FORM_LABEL_CLASS}>
                Call Direction
              </FieldLabel>
              <Select
                items={CALL_DIRECTION_OPTIONS}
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
                  {CALL_DIRECTION_OPTIONS.map((option) => (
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
                Call Start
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
                    className={CRM_FORM_INPUT_CLASS}
                  />
                </NumberInputGroup>
              </NumberInput>
            </Field>
            <Field name="callResult">
              <FieldLabel className={CRM_FORM_LABEL_CLASS}>
                Call Result
              </FieldLabel>
              <Input
                value={values.callResult}
                onValueChange={(value) => onChange("callResult", value)}
                placeholder="Connected, voicemail, callback…"
                className={CRM_FORM_INPUT_CLASS}
              />
            </Field>
          </>
        ) : null}
      </div>
    </FieldSet>
  );
}
