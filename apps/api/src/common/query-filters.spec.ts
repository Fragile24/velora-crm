import 'reflect-metadata';
import { BadRequestException } from '@nestjs/common';
import { parseAccountFilterParams } from '../accounts/dto/account-query.dto.js';
import { ACCOUNT_TYPES } from '../accounts/accounts.constants.js';
import {
  ACTIVITY_PRIORITIES,
  ACTIVITY_STATUSES,
} from '../activities/activities.constants.js';
import { parseActivityFilterParams } from '../activities/dto/activity-query.dto.js';
import { CAMPAIGN_STATUSES, CAMPAIGN_TYPES } from '../campaigns/campaigns.constants.js';
import { CampaignsController } from '../campaigns/campaigns.controller.js';
import { parseCampaignFilterParams } from '../campaigns/dto/campaign-query.dto.js';
import {
  CONTACT_STATUSES,
} from '../contacts/contacts.constants.js';
import { parseContactFilterParams } from '../contacts/dto/contact-query.dto.js';
import { DealsController } from '../deals/deals.controller.js';
import { parseDealFilterParams } from '../deals/dto/deal-query.dto.js';
import { DEAL_STAGES } from '../deals/deals.constants.js';
import {
  LEAD_RATINGS,
  LEAD_SOURCES,
  LEAD_STATUSES,
} from '../leads/leads.constants.js';
import { LeadsController } from '../leads/leads.controller.js';
import { parseLeadFilterParams } from '../leads/dto/lead-query.dto.js';
import { PERMISSIONS } from '../rbac/permissions.constants.js';
import { REQUIRED_PERMISSIONS_KEY } from '../rbac/require-permissions.decorator.js';

type FilterParser = (raw: Record<string, any>, strict?: boolean) => any;

interface FilterCase {
  name: string;
  parse: FilterParser;
  stringFields: string[];
  numberFields: string[];
  enumFields: { field: string; value: string }[];
}

const FILTER_CASES: FilterCase[] = [
  {
    name: 'lead',
    parse: parseLeadFilterParams,
    stringFields: ['search', 'industry', 'ownerId', 'country', 'city'],
    numberFields: ['minRevenue', 'maxRevenue'],
    enumFields: [
      { field: 'leadStatus', value: LEAD_STATUSES[0] },
      { field: 'leadSource', value: LEAD_SOURCES[0] },
      { field: 'rating', value: LEAD_RATINGS[0] },
    ],
  },
  {
    name: 'account',
    parse: parseAccountFilterParams,
    stringFields: ['search', 'ownerId', 'industry', 'country', 'city'],
    numberFields: ['minRevenue', 'maxRevenue'],
    enumFields: [{ field: 'type', value: ACCOUNT_TYPES[0] }],
  },
  {
    name: 'contact',
    parse: parseContactFilterParams,
    stringFields: ['search', 'ownerId', 'department', 'country', 'city'],
    numberFields: [],
    enumFields: [{ field: 'status', value: CONTACT_STATUSES[0] }],
  },
  {
    name: 'deal',
    parse: parseDealFilterParams,
    stringFields: ['search', 'ownerId', 'accountId'],
    numberFields: ['minValue', 'maxValue'],
    enumFields: [{ field: 'stage', value: DEAL_STAGES[0] }],
  },
  {
    name: 'activity',
    parse: parseActivityFilterParams,
    stringFields: [
      'search',
      'ownerId',
      'accountId',
      'contactId',
      'dealId',
    ],
    numberFields: [],
    enumFields: [
      { field: 'status', value: ACTIVITY_STATUSES[0] },
      { field: 'priority', value: ACTIVITY_PRIORITIES[0] },
    ],
  },
  {
    name: 'campaign',
    parse: parseCampaignFilterParams,
    stringFields: ['search', 'ownerId'],
    numberFields: ['minBudget', 'maxBudget'],
    enumFields: [
      { field: 'type', value: CAMPAIGN_TYPES[0] },
      { field: 'status', value: CAMPAIGN_STATUSES[0] },
    ],
  },
];

describe('strict CRM query filter parsers', () => {
  describe.each(FILTER_CASES)('$name filter parser', (testCase) => {
    it.each(testCase.stringFields)(
      'rejects non-string %s values in strict mode',
      (field) => {
        expect(() => testCase.parse({ [field]: 123 }, true)).toThrow(
          BadRequestException,
        );
        expect(() => testCase.parse({ [field]: ['x'] }, true)).toThrow(
          BadRequestException,
        );
        expect(() => testCase.parse({ [field]: true }, true)).toThrow(
          BadRequestException,
        );
        expect(() => testCase.parse({ [field]: {} }, true)).toThrow(
          BadRequestException,
        );
      },
    );

    it.each(testCase.numberFields)(
      'rejects boolean, array, and object %s values in strict mode',
      (field) => {
        expect(() => testCase.parse({ [field]: true }, true)).toThrow(
          BadRequestException,
        );
        expect(() => testCase.parse({ [field]: false }, true)).toThrow(
          BadRequestException,
        );
        expect(() => testCase.parse({ [field]: [] }, true)).toThrow(
          BadRequestException,
        );
        expect(() => testCase.parse({ [field]: {} }, true)).toThrow(
          BadRequestException,
        );
      },
    );

    it.each(testCase.enumFields)(
      'rejects non-string elements in $field enum arrays in strict mode',
      ({ field }) => {
        expect(() => testCase.parse({ [field]: [123] }, true)).toThrow(
          BadRequestException,
        );
        expect(() => testCase.parse({ [field]: [null] }, true)).toThrow(
          BadRequestException,
        );
      },
    );

    it('accepts valid strings, numbers, null, and undefined', () => {
      const stringInput = Object.fromEntries(
        testCase.stringFields.map((field) => [field, '  value  ']),
      );
      const numberInput = Object.fromEntries(
        testCase.numberFields.map((field) => [field, ' 12.5 ']),
      );
      const parsedStrings = testCase.parse(stringInput, true);
      for (const field of testCase.stringFields) {
        expect(parsedStrings[field]).toBe('value');
      }

      const numericParsed = testCase.parse(
        Object.fromEntries(
          testCase.numberFields.map((field) => [field, 25]),
        ),
        true,
      );
      for (const field of testCase.numberFields) {
        expect(numericParsed[field]).toBe(25);
      }

      const parsedStringNumbers = testCase.parse(numberInput, true);
      for (const field of testCase.numberFields) {
        expect(parsedStringNumbers[field]).toBe(12.5);
      }

      const nulls = Object.fromEntries([
        ...testCase.stringFields.map((field) => [field, null]),
        ...testCase.numberFields.map((field) => [field, null]),
      ]);
      const undefinedValues = Object.fromEntries([
        ...testCase.stringFields.map((field) => [field, undefined]),
        ...testCase.numberFields.map((field) => [field, undefined]),
      ]);
      expect(() => testCase.parse(nulls, true)).not.toThrow();
      expect(() => testCase.parse(undefinedValues, true)).not.toThrow();
    });

    it('accepts valid enum string values in strict mode', () => {
      for (const { field, value } of testCase.enumFields) {
        const parsed = testCase.parse({ [field]: [value] }, true);
        expect(parsed[field]).toEqual([value]);
      }
    });

    it('returns undefined for blank numeric strings instead of coercing to 0', () => {
      for (const field of testCase.numberFields) {
        const parsed = testCase.parse(
          { [field]: '   ' },
          true,
        );
        expect(parsed[field]).toBeUndefined();
      }
    });

    it('stays lenient for non-string string fields when strict is false', () => {
      for (const field of testCase.stringFields) {
        const parsed = testCase.parse({ [field]: 123 }, false);
        expect(parsed[field]).toBeUndefined();
        const parsedArray = testCase.parse({ [field]: ['x'] }, false);
        expect(parsedArray[field]).toBeUndefined();
      }
    });

    it('stays lenient for non-string numeric values when strict is false', () => {
      for (const field of testCase.numberFields) {
        for (const invalid of [true, false, [], {}, '   ']) {
          const parsed = testCase.parse({ [field]: invalid }, false);
          expect(parsed[field]).toBeUndefined();
        }
      }
    });

    it('stays lenient for non-string enum array elements when strict is false', () => {
      for (const { field } of testCase.enumFields) {
        const parsed = testCase.parse({ [field]: [123] }, false);
        expect(parsed[field]).toBeUndefined();
      }
    });
  });
});

describe('record-link endpoint permissions', () => {
  const linkHandlers = [
    {
      controller: LeadsController,
      method: 'findCampaigns',
      permissions: [PERMISSIONS.LEADS_READ, PERMISSIONS.CAMPAIGNS_READ],
    },
    {
      controller: LeadsController,
      method: 'linkCampaign',
      permissions: [PERMISSIONS.LEADS_UPDATE, PERMISSIONS.CAMPAIGNS_READ],
    },
    {
      controller: LeadsController,
      method: 'unlinkCampaign',
      permissions: [PERMISSIONS.LEADS_UPDATE, PERMISSIONS.CAMPAIGNS_READ],
    },
    {
      controller: LeadsController,
      method: 'findDeals',
      permissions: [PERMISSIONS.LEADS_READ, PERMISSIONS.DEALS_READ],
    },
    {
      controller: LeadsController,
      method: 'linkDeal',
      permissions: [PERMISSIONS.LEADS_UPDATE, PERMISSIONS.DEALS_READ],
    },
    {
      controller: LeadsController,
      method: 'unlinkDeal',
      permissions: [PERMISSIONS.LEADS_UPDATE, PERMISSIONS.DEALS_READ],
    },
    {
      controller: DealsController,
      method: 'findLeads',
      permissions: [PERMISSIONS.DEALS_READ, PERMISSIONS.LEADS_READ],
    },
    {
      controller: DealsController,
      method: 'linkLead',
      permissions: [PERMISSIONS.DEALS_UPDATE, PERMISSIONS.LEADS_READ],
    },
    {
      controller: DealsController,
      method: 'unlinkLead',
      permissions: [PERMISSIONS.DEALS_UPDATE, PERMISSIONS.LEADS_READ],
    },
    {
      controller: CampaignsController,
      method: 'findLeads',
      permissions: [PERMISSIONS.CAMPAIGNS_READ, PERMISSIONS.LEADS_READ],
    },
    {
      controller: CampaignsController,
      method: 'linkLead',
      permissions: [PERMISSIONS.CAMPAIGNS_UPDATE, PERMISSIONS.LEADS_READ],
    },
    {
      controller: CampaignsController,
      method: 'unlinkLead',
      permissions: [PERMISSIONS.CAMPAIGNS_UPDATE, PERMISSIONS.LEADS_READ],
    },
  ];

  it.each(linkHandlers)(
    '$controller.name.$method requires both source and target permissions',
    ({ controller, method, permissions }) => {
      const handler = (controller.prototype as Record<string, unknown>)[method];
      const required = Reflect.getMetadata(REQUIRED_PERMISSIONS_KEY, handler);
      expect(required).toEqual(permissions);
    },
  );
});
