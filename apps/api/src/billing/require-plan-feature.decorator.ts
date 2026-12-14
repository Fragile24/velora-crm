import { SetMetadata } from '@nestjs/common';
import type { PlanFeature } from './billing.constants.js';

export const REQUIRED_PLAN_FEATURES_KEY = 'velora:required_plan_features';

export const RequirePlanFeature = (...features: PlanFeature[]) =>
  SetMetadata(REQUIRED_PLAN_FEATURES_KEY, features);
