import { applyDecorators, UseGuards } from '@nestjs/common';
import {
  minutes,
  Throttle,
  ThrottlerGuard,
  ThrottlerModuleOptions,
} from '@nestjs/throttler';
import { Request } from 'express';

const isTest = (): boolean => process.env.NODE_ENV === 'test';

export const throttlerConfig: ThrottlerModuleOptions = {
  throttlers: [{ ttl: minutes(1), limit: 10 }],
  skipIf: isTest,
};

// The frontend server signs users in, so all of them share one IP address.
const getSignInTracker = ({ ip, body }: Request): string =>
  `${ip}:${String((body as { email?: unknown } | undefined)?.email).toLowerCase()}`;

export const LimitRequests = () => UseGuards(ThrottlerGuard);

/** A listing takes up to 30 photos and each one is a separate request. */
export const LimitUploads = () =>
  applyDecorators(LimitRequests(), Throttle({ default: { limit: 60 } }));

export const LimitSignIns = () =>
  applyDecorators(
    LimitRequests(),
    Throttle({
      default: {
        getTracker: (request) => getSignInTracker(request as Request),
      },
    }),
  );
