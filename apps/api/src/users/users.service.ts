import {
  Injectable, NotFoundException, ForbiddenException, ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import { Tenant } from '../tenants/entities/tenant.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private usersRepo: Repository<User>,
    @InjectRepository(Tenant) private tenantsRepo: Repository<Tenant>,
  ) {}

  async findTenantMembers(tenantId: string): Promise<User[]> {
    return this.usersRepo.find({
      where: { tenantId, isActive: true },
      order: { createdAt: 'ASC' },
    });
  }

  async findMe(userId: string): Promise<User> {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuário não encontrado');
    return user;
  }

  async addMember(
    tenantId: string,
    data: { name: string; email: string; password: string },
  ): Promise<User> {
    const tenant = await this.tenantsRepo.findOne({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Tenant não encontrado');

    const currentCount = await this.usersRepo.count({
      where: { tenantId, isActive: true },
    });

    if (currentCount >= tenant.maxTotalMembers) {
      throw new ForbiddenException(
        `Plano ${tenant.plan} permite no máximo ${tenant.maxTotalMembers} membros`,
      );
    }

    const existing = await this.usersRepo.findOne({ where: { email: data.email } });
    if (existing) throw new ConflictException('Email já cadastrado');

    const user = this.usersRepo.create({
      tenantId,
      name: data.name,
      email: data.email,
      passwordHash: await bcrypt.hash(data.password, 12),
      isOwner: false,
    });
    return this.usersRepo.save(user);
  }

  async updateProfile(
    userId: string,
    data: { name?: string; avatarUrl?: string },
  ): Promise<User> {
    await this.usersRepo.update(userId, data);
    return this.findMe(userId);
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.usersRepo.findOne({
      where: { id: userId },
      select: ['id', 'passwordHash'],
    });
    if (!user) throw new NotFoundException('Usuário não encontrado');

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) throw new ForbiddenException('Senha atual incorreta');

    await this.usersRepo.update(userId, {
      passwordHash: await bcrypt.hash(newPassword, 12),
    });
  }

  async deactivate(userId: string, tenantId: string): Promise<void> {
    const user = await this.usersRepo.findOne({ where: { id: userId, tenantId } });
    if (!user) throw new NotFoundException('Usuário não encontrado');
    if (user.isOwner) throw new ForbiddenException('Não é possível remover o administrador');
    await this.usersRepo.update(userId, { isActive: false });
  }
}
