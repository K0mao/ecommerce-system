import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Product extends Document {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  price: number;

  @Prop()
  description: string;

  @Prop()
  image: string;

  @Prop({ default: 0 })
  stock: number;

  @Prop({default: true})
  isActive: boolean
  
  @Prop({default: 0})
  sold: number
  
  @Prop()
  category: string
}
export const ProductSchema = SchemaFactory.createForClass(Product);
