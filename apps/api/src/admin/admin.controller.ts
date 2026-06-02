import {
  Controller, Get, Patch, Param, Body,
  UseGuards, NotFoundException, HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiSecurity } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Public } from '../common/decorators/public.decorator';
import { Tenant, PlanType } from '../tenants/entities/tenant.entity';
import { User } from '../users/entities/user.entity';
import { AdminGuard } from './admin.guard';
import { UpdatePlanDto } from './dto/update-plan.dto';

// Default member limits per plan
const PLAN_LIMITS: Record<PlanType, number> = {
  trial:    1,
  starter:  1,
  family:   4,
  lifetime: 10,
};

@ApiTags('admin')
@ApiSecurity('admin-key')
@Controller('admin')
@Public()          // skip JwtAuthGuard — AdminGuard handles auth
@UseGuards(AdminGuard)
export class AdminController {
  constructor(
    @InjectRepository(Tenant) private tenantsRepo: Repository<Tenant>,
    @InjectRepository(User)   private usersRepo:   Repository<User>,
  ) {}

  // ── GET /admin/tenants ─────────────────────────────────────
  @Get('tenants')
  async listTenants() {
    const tenants = await this.tenantsRepo.find({
      order: { createdAt: 'DESC' },
    });

    // Attach member count to each tenant
    const counts = await this.usersRepo
      .createQueryBuilder('u')
      .select('u.tenantId', 'tenantId')
      .addSelect('COUNT(*)', 'count')
      .where('u.isActive = :active', { active: true })
      .groupBy('u.tenantId')
      .getRawMany<{ tenantId: string; count: string }>();

    const countMap = Object.fromEntries(
      counts.map(({ tenantId, count }) => [tenantId, Number(count)]),
    );

    return tenants.map((t) => ({
      id:             t.id,
      name:           t.name,
      slug:           t.slug,
      plan:           t.plan,
      maxMembers:     t.maxTotalMembers,
      activeMembers:  countMap[t.id] ?? 0,
      trialExpiresAt: t.trialExpiresAt,
      planExpiresAt:  t.planExpiresAt,
      isTrialExpired: t.isTrialExpired,
      createdAt:      t.createdAt,
    }));
  }

  // ── GET /admin/tenants/:id ─────────────────────────────────
  @Get('tenants/:id')
  async getTenant(@Param('id') id: string) {
    const tenant = await this.tenantsRepo.findOne({ where: { id } });
    if (!tenant) throw new NotFoundException('Tenant não encontrado');

    const members = await this.usersRepo.find({
      where: { tenantId: id },
      select: ['id', 'name', 'email', 'isOwner', 'isActive', 'lastSeenAt', 'createdAt'],
      order: { createdAt: 'ASC' },
    });

    return { ...tenant, members };
  }

  // ── PATCH /admin/tenants/:id/plan ──────────────────────────
  @Patch('tenants/:id/plan')
  @HttpCode(200)
  async updatePlan(
    @Param('id') id: string,
    @Body() dto: UpdatePlanDto,
  ) {
    const tenant = await this.tenantsRepo.findOne({ where: { id } });
    if (!tenant) throw new NotFoundException('Tenant não encontrado');

    tenant.plan       = dto.plan;
    tenant.maxMembers = dto.maxMembers ?? PLAN_LIMITS[dto.plan];
    tenant.planExpiresAt = dto.planExpiresAt ? new Date(dto.planExpiresAt) : null;

    // Clear trial expiry when upgrading out of trial
    if (dto.plan !== 'trial') {
      tenant.trialExpiresAt = null;
    }

    await this.tenantsRepo.save(tenant);

    return {
      id:            tenant.id,
      name:          tenant.name,
      plan:          tenant.plan,
      maxMembers:    tenant.maxTotalMembers,
      planExpiresAt: tenant.planExpiresAt,
    };
  }
}
