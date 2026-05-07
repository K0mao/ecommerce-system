import { Controller, Post, Get, Body, UseGuards, Req } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  /**
   * ดึง Omise public key (ไม่ต้องยืนยันตัวตน — public key ปลอดภัยในการเปิดเผย)
   */
  @Get('omise-key')
  getOmiseKey() {
    return this.paymentService.getPublicKey();
  }

  /**
   * สร้างการชำระเงินผ่าน Omise token
   * Frontend ส่ง: { orderId, token }
   */
  @UseGuards(AuthGuard('jwt'))
  @Post('charge')
  async createCharge(
    @Req() req: any,
    @Body() body: { orderId: string; token: string },
  ) {
    if (!body.orderId || !body.token) {
      throw new Error('orderId and token are required');
    }
    return this.paymentService.createCharge(
      body.orderId,
      body.token,
      req.user.publicId,
    );
  }

  /**
   * จำลองการชำระเงิน — จำลองการชำระสำเร็จโดยไม่ต้องใช้ Omise
   * Frontend ส่ง: { orderId }
   */
  @UseGuards(AuthGuard('jwt'))
  @Post('mock-charge')
  async mockCharge(
    @Req() req: any,
    @Body() body: { orderId: string },
  ) {
    if (!body.orderId) {
      throw new Error('orderId is required');
    }
    return this.paymentService.mockCharge(body.orderId, req.user.publicId);
  }
}
