import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule, ObserveInstrument } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { validationPipeOptions } from './config/validation.config.js';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { applyTrustProxy } from './config/http.config.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
  });
  applyTrustProxy(
    app,
    Number(app.get(ConfigService).get('TRUST_PROXY_HOPS') ?? 0),
  );
  app.useGlobalPipes(new ValidationPipe(validationPipeOptions));
  const swaggerConfig = new DocumentBuilder()
    .setTitle('AI Developer Assistant')
    .setDescription('AI Developer Assistant API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup('docs', app, document);
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
