import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { HealthModule } from './modules/health/health.module.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseConfig } from './config/database.config.js';
import { UsersModule } from './modules/users/users.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ProjectsModule } from './modules/projects/projects.module.js';
import { DocumentsModule } from './modules/documents/documents.module.js';
import { validateEnv } from './config/env.validation.js';
import { RequestLoggerMiddleware } from './common/http/request-logger.middleware.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

// The users endpoints require authentication but have no authorization
// rules yet (any signed-in user could edit any user), so they are only
// mounted in development and test. Anywhere else (production, or NODE_ENV
// unset) the routes do not exist.
const isDevOrTest = ['development', 'test'].includes(
  process.env.NODE_ENV ?? '',
);

@Module({
  imports: [
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: databaseConfig,
    }),
    HealthModule,
    AuthModule,
    // Mounted everywhere: unlike users, every route enforces ownership.
    ProjectsModule,
    // Mounted everywhere: every route checks project ownership.
    DocumentsModule,
    ...(isDevOrTest ? [UsersModule] : []),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // Access log for every route, unknown ones included (404). Off in tests,
    // where hundreds of requests would bury the test output.
    if (process.env.NODE_ENV !== 'test') {
      consumer.apply(RequestLoggerMiddleware).forRoutes('*');
    }
  }
}
