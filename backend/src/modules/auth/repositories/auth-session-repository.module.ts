import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthSession } from '../entities/auth-session.entity.js';
import { AuthSessionRepository } from './auth-session.repository.js';

@Module({
  imports: [TypeOrmModule.forFeature([AuthSession])],
  providers: [AuthSessionRepository],
  exports: [AuthSessionRepository],
})
export class AuthSessionRepositoryModule {}
