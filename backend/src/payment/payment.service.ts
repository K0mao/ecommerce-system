import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Order, OrderStatus } from '../orders/order.schema';

@Injectable()
export class PaymentService {
  constructor(
    private configService: ConfigService,
    @InjectModel(Order.name) private orderModel: Model<Order>,
  ) {}

  private get omiseSecretKey(): string {
    const key = this.configService.get<string>('OMISE_SECRET_KEY');
    if (!key) {
      throw new Error('OMISE_SECRET_KEY is not configured');
    }
    return key;
  }

  /**
   * สร้างการชำระเงินผ่าน Omise API
   * ขั้นตอน: Frontend สร้าง token ผ่าน Omise.js → ส่ง token ไป backend → backend ทำการชำระ
   */
  async createCharge(orderId: string, token: string, publicId: string) {
    const order = await this.orderModel.findById(orderId);
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException('Order is not pending');
    }

    // ยอดเงินต้องเป็นหน่วยเล็กสุด (สตางค์ สำหรับเงินบาท)
    const amount = Math.round(order.total * 100);

    try {
      const response = await fetch('https://api.omise.co/charges', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(this.omiseSecretKey + ':').toString('base64')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount,
          currency: 'thb',
          card: token,
          description: `Order ${orderId}`,
          metadata: {
            orderId: orderId.toString(),
          },
        }),
      });

      const charge = await response.json();

      if (!response.ok || charge.status === 'failed') {
        // อัปเดตสถานะออเดอร์เป็นยกเลิกเมื่อชำระเงินไม่สำเร็จ
        order.status = OrderStatus.CANCELLED;
        await order.save();

        throw new BadRequestException(
          charge.message || 'Payment failed. Please try again.',
        );
      }

      // อัปเดตสถานะออเดอร์เป็นชำระแล้ว
      order.status = OrderStatus.PAID;
      await order.save();

      return {
        chargeId: charge.id,
        status: charge.status,
        amount: charge.amount,
        currency: charge.currency,
        paidAt: charge.paid_at,
        order: await order.populate('items.productId'),
      };
    } catch (error: any) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(
        error.message || 'Payment processing error. Please try again.',
      );
    }
  }

  /**
   * จำลองการชำระเงิน — จำลองการชำระสำเร็จโดยไม่ต้องเรียก Omise
   * มีประโยชน์สำหรับทดสอบขั้นตอน checkout ทั้งหมดโดยไม่ต้องใช้คีย์ชำระเงินจริง
   */
  async mockCharge(orderId: string, publicId: string) {
    const order = await this.orderModel.findById(orderId);
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException('Order is not pending');
    }

    // จำลองการหน่วงเวลาประมวลผล
    await new Promise((resolve) => setTimeout(resolve, 1500));

    // ทำเครื่องหมายว่าชำระแล้ว
    order.status = OrderStatus.PAID;
    await order.save();

    return {
      chargeId: `mock_chrg_${Date.now()}`,
      status: 'successful',
      amount: Math.round(order.total * 100),
      currency: 'thb',
      paidAt: new Date().toISOString(),
      order: await order.populate('items.productId'),
      mock: true,
    };
  }

  /**
   * ดึง Omise public key สำหรับ frontend (เพื่อเริ่มต้น Omise.js)
   */
  getPublicKey(): { publicKey: string } {
    const publicKey = this.configService.get<string>('OMISE_PUBLIC_KEY');
    if (!publicKey) {
      throw new Error('OMISE_PUBLIC_KEY is not configured');
    }
    return { publicKey };
  }
}
