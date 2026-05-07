import {Prop, Schema, SchemaFactory} from '@nestjs/mongoose'
import { Type } from 'class-transformer'
import {Document, Types} from 'mongoose'


@Schema({_id: false})
export class CartItem{
    @Prop({type: Types.ObjectId, ref: 'Product', required: true})
    productId: Types.ObjectId

    @Prop({required: true, default: 1})
    quantity: number
}
export const CartItemSchema = SchemaFactory.createForClass(CartItem)



@Schema({timestamps: true})
export class Cart extends Document{
   @Prop({type: Types.ObjectId, ref: 'User', required: true})
   userId: Types.ObjectId

   @Prop({type: [CartItemSchema], default: []})
   items: CartItem[]
   
}
export const CartSchema = SchemaFactory.createForClass(Cart)