import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class ClientIpThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    const cfIp = req.headers?.['cf-connecting-ip'];
    if (typeof cfIp === 'string' && cfIp.trim()) {
      return cfIp.trim();
    }

    const forwarded = req.headers?.['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
      const firstIp = forwarded.split(',')[0]?.trim();
      if (firstIp) return firstIp;
    } else if (Array.isArray(forwarded) && forwarded[0]) {
      const firstIp = String(forwarded[0]).split(',')[0]?.trim();
      if (firstIp) return firstIp;
    }

    return req.ip || 'unknown';
  }
}
