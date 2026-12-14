import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { TenantAwareRequest } from '../tenancy/current-tenant.decorator.js';
import { PUBLIC_TENANT_KEY } from '../tenancy/public-tenant.decorator.js';
import {
  PLAN_FEATURE_LABELS,
  getMinimumPlanForFeature,
  getPlanLabel,
  hasPlanFeature,
  type PlanFeature,
} from './billing.constants.js';
import { REQUIRED_PLAN_FEATURES_KEY } from './require-plan-feature.decorator.js';

@Injectable()
export class PlanFeatureGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      PUBLIC_TENANT_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) {
      return true;
    }

    const requiredFeatures = this.reflector.getAllAndMerge<PlanFeature[]>(
      REQUIRED_PLAN_FEATURES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredFeatures || requiredFeatures.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<TenantAwareRequest>();
    const plan = request.tenant?.plan ?? 'FREE';

    for (const feature of requiredFeatures) {
      if (!hasPlanFeature(plan, feature)) {
        const requiredPlan = getMinimumPlanForFeature(feature);
        const requiredPlanName = getPlanLabel(requiredPlan);
        const featureLabel = PLAN_FEATURE_LABELS[feature];
        throw new ForbiddenException({
          statusCode: 403,
          code: 'PLAN_UPGRADE_REQUIRED',
          feature,
          currentPlan: plan,
          requiredPlan,
          message: `${featureLabel} is available on the ${requiredPlanName} plan and above.`,
        });
      }
    }

    return true;
  }
}
