
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Validation globale
  app.useGlobalPipes(new ValidationPipe({ 
    transform: true,
    whitelist: true 
  }));
  
  // CORS
  app.enableCors();
  
  // ==========================================
  // CONFIGURATION SWAGGER
  // ==========================================
  const config = new DocumentBuilder()
    .setTitle('QueuePay API')
    .setDescription('API de gestion de file d\'attente - QueuePay')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Entrez votre token JWT',
        in: 'header',
      },
      'JWT-auth',
    )
    .addTag('auth', 'Authentification & OTP')
    .addTag('services', 'Recherche de services')
    .addTag('queues', 'Gestion des files d\'attente')
    .addTag('wallet', 'Portefeuille numérique')
    .addTag('admin', 'Dashboard administrateur')
    .build();
  
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);
  
  // ==========================================
  // FIX: Gérer les BigInt pour la sérialisation JSON
  // ==========================================
  (BigInt.prototype as any).toJSON = function () {
    return Number(this);
  };
  
  // ==========================================
  // LANCEMENT DE L'API
  // ==========================================
  await app.listen(3000, '0.0.0.0');
  console.log('🚀 QueuePay API running on http://localhost:3000');
  console.log('📚 Swagger documentation: http://localhost:3000/api-docs');
}
bootstrap();