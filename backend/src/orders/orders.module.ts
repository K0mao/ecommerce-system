import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

import { MongooseModule } from '@nestjs/mongoose';
import { Order, OrderSchema } from './order.schema';
import { Product, ProductSchema } from 'src/products/product.schema';
import { Cart, CartSchema } from 'src/cart/cart.schema';
import { UserModule } from 'src/auth/user/user.module';
@Module({
  imports:[
    UserModule,
    MongooseModule.forFeature([
      {name: Order.name, schema: OrderSchema},
      {name: Product.name, schema: ProductSchema},
      {name: Cart.name, schema: CartSchema}
    ])
  ],
  controllers: [OrdersController],
  providers: [OrdersService]
})
export class OrdersModule {}
