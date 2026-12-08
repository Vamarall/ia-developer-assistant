import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthSession } from '../entities/auth-session.entity.js';

export interface CreateSessionData {
  id: string;
  userId: string;
  refreshTokenHash: string;
  expiresAt: Date;
}

export interface RotateSessionData {
  sessionId: string;
  currentHash: string;
  newHash: string;
  newExpiresAt: Date;
}

@Injectable()
export class AuthSessionRepository {
  constructor(
    @InjectRepository(AuthSession)
    private readonly repository: Repository<AuthSession>,
  ) {}

  async create(data: CreateSessionData): Promise<void> {
    await this.repository.insert(data);
  }

  /**
   * Swaps the refresh token hash in a single conditional UPDATE and returns
   * the session's user id, or null when nothing matched (unknown session,
   * wrong or already-rotated token, revoked or expired session).
   *
   * Atomic: Postgres locks the row, so of two concurrent requests carrying
   * the same token only one matches `refresh_token_hash = :currentHash`; the
   * other re-checks the WHERE after the first commits and updates 0 rows.
   * There is no gap between "read and check" and "write".
   */
  async rotate({
    sessionId,
    currentHash,
    newHash,
    newExpiresAt,
  }: RotateSessionData): Promise<{ userId: string } | null> {
    const result = await this.repository
      .createQueryBuilder()
      .update(AuthSession)
      .set({
        refreshTokenHash: newHash,
        expiresAt: newExpiresAt,
        lastUsedAt: () => 'now()',
      })
      .where('id = :sessionId', { sessionId })
      .andWhere('refresh_token_hash = :currentHash', { currentHash })
      .andWhere('revoked_at IS NULL')
      .andWhere('expires_at > now()')
      // String form: emitted as-is (`RETURNING user_id`). The array form
      // expects entity property names and silently drops unknown ones.
      .returning('user_id')
      .execute();

    const row = (result.raw as { user_id: string }[])[0];
    return row ? { userId: row.user_id } : null;
  }

  /**
   * Revokes an active (not revoked, not expired) session. Returns true when a
   * session was revoked by this call.
   *
   * With `refreshTokenHash`, only revokes when it matches the current token:
   * the caller must prove possession of the secret, not just know the id.
   */
  async revoke(
    sessionId: string,
    { refreshTokenHash }: { refreshTokenHash?: string } = {},
  ): Promise<boolean> {
    const query = this.repository
      .createQueryBuilder()
      .update(AuthSession)
      .set({ revokedAt: () => 'now()' })
      .where('id = :sessionId', { sessionId })
      .andWhere('revoked_at IS NULL')
      .andWhere('expires_at > now()');
    if (refreshTokenHash !== undefined) {
      query.andWhere('refresh_token_hash = :refreshTokenHash', {
        refreshTokenHash,
      });
    }
    const result = await query.execute();
    return (result.affected ?? 0) > 0;
  }
}
