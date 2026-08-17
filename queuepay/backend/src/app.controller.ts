import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  getHello(): string {
    return '🚀 QueuePay API est en ligne !';
  }

  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      service: 'QueuePay API',
      timestamp: new Date().toISOString(),
    };
  }
}