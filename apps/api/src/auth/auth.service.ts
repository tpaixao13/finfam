import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { randomBytes, createHash } from 'crypto';
import { User } from '../users/entities/user.entity';
import { Tenant } from '../tenants/entities/tenant.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './strategies/jwt.strategy';
import { RefreshPayload } from './strategies/refresh.strategy';

interface RequestMeta {
  ip?: string;
  userAgent?: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private usersRepo: Repository<User>,
    @InjectRepository(Tenant)
    private tenantsRepo: Repository<Tenant>,
    @InjectRepository(RefreshToken)
    private refreshRepo: Repository<RefreshToken>,
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  async register(dto: RegisterDto, meta?: RequestMeta) {
    const existing = await this.usersRepo.findOne({
      where: { email: dto.email },
    });
    if (existing) throw new ConflictException('Email já cadastrado');

    const slug = this.generateSlug(dto.tenantName);
    const tenant = this.tenantsRepo.create({
      name: dto.tenantName,
      slug: await this.uniqueSlug(slug),
      plan: 'trial',
      maxMembers: 1,
      trialExpiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    });
    await this.tenantsRepo.save(tenant);

    const user = this.usersRepo.create({
      tenantId: tenant.id,
      name: dto.userName,
      email: dto.email,
      passwordHash: await bcrypt.hash(dto.password, 12),
      isOwner: true,
    });
    await this.usersRepo.save(user);

    return this.buildTokenResponse(user, tenant, meta);
  }

  async login(dto: LoginDto, meta?: RequestMeta) {
    const user = await this.usersRepo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .leftJoinAndSelect('u.tenant', 'tenant')
      .where('u.email = :email', { email: dto.email })
      .andWhere('u.isActive = true')
      .getOne();

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    await this.usersRepo.update(user.id, { lastSeenAt: new Date() });

    return this.buildTokenResponse(user, user.tenant, meta);
  }

  async refresh(payload: RefreshPayload, meta?: RequestMeta) {
    const token = await this.refreshRepo.findOne({
      where: { id: payload.tokenId, revoked: false },
      relations: ['user', 'user.tenant'],
    });

    if (!token || token.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token inválido ou expirado');
    }

    // Rotate: revoke old token, issue new one
    await this.refreshRepo.update(token.id, { revoked: true });

    const accessToken = this.signAccess(token.user, token.user.tenant);
    const refreshToken = await this.createRefresh(token.user, token.user.tenant, meta);
    return { accessToken, refreshToken };
  }

  async logout(tokenId: string) {
    await this.refreshRepo.update({ id: tokenId }, { revoked: true });
  }

  async logoutAll(userId: string) {
    await this.refreshRepo.update({ userId }, { revoked: true });
  }

  // ── Helpers ──────────────────────────────────────────────

  private async buildTokenResponse(
    user: User,
    tenant: Tenant,
    meta?: RequestMeta,
  ) {
    const accessToken = this.signAccess(user, tenant);
    const refreshToken = await this.createRefresh(user, tenant, meta);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        isOwner: user.isOwner,
      },
      tenant: {
        id: tenant.id,
        name: tenant.name,
        plan: tenant.plan,
        trialExpiresAt: tenant.trialExpiresAt ?? null,
      },
    };
  }

  private signAccess(user: User, tenant: Tenant): string {
    const payload: JwtPayload = {
      sub: user.id,
      tenantId: tenant.id,
      email: user.email,
      isOwner: user.isOwner,
    };
    return this.jwtService.sign(payload, {
      secret: this.config.getOrThrow('JWT_SECRET'),
      expiresIn: this.config.get('JWT_EXPIRES_IN', '15m'),
    });
  }

  private async createRefresh(
    user: User,
    tenant: Tenant,
    meta?: RequestMeta,
  ): Promise<string> {
    const raw = randomBytes(64).toString('hex');
    const hash = createHash('sha256').update(raw).digest('hex');

    const record = this.refreshRepo.create({
      userId: user.id,
      tenantId: tenant.id,
      tokenHash: hash,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      userAgent: meta?.userAgent ?? null,
      ipAddress: meta?.ip ?? null,
    });
    await this.refreshRepo.save(record);

    return this.jwtService.sign(
      { sub: user.id, tenantId: tenant.id, tokenId: record.id } as RefreshPayload,
      {
        secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
        expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '30d'),
      },
    );
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 50);
  }

  private async uniqueSlug(base: string): Promise<string> {
    let slug = base;
    let attempt = 0;
    while (await this.tenantsRepo.findOne({ where: { slug } })) {
      attempt++;
      slug = `${base}-${attempt}`;
    }
    return slug;
  }
}
