import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../common/enums/role.enum';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  developers() {
    return this.users.find({
      where: { role: Role.DEVELOPER },
      select: { id: true, name: true },
      order: { name: 'ASC', id: 'ASC' },
    });
  }
}
