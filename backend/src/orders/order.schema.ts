import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document, Types} from 'mongoose';

export enum OrderStatus{
  PENDING = 'pending',
  PAID = 'paid',
  SHIPPED = 'shipped',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

@Schema({timestamps: true})
export class Order extends Document {
  @Prop({type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true})
  userId: Types.ObjectId;

  @Prop([
    {
      productId: {type: mongoose.Schema.Types.ObjectId, ref: 'Product'},
      quantity: Number,
      price: Number,
    },
  ])
  items: {
    productId: string;
    quantity: number;
    price: number;
  }[];
  @Prop({required: true})
  total: number;
  @Prop({required: true})
  name: string
  @Prop({required: true})
  phone: string
  @Prop({required: true})
  address: string
  @Prop({type: String, enum: OrderStatus, default: OrderStatus.PENDING})
  status: OrderStatus
}
export const OrderSchema = SchemaFactory.createForClass(Order)
