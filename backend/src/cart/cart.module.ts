import { Module } from '@nestjs/common';
import { CartService } from './cart.service';
import { CartController } from './cart.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Cart, CartSchema } from './cart.schema';
import { UserService } from 'src/auth/user/user.service';
import { UserModule } from 'src/auth/user/user.module';
@Module({
  imports: [
    MongooseModule.forFeature([
      {name: Cart.name, schema: CartSchema}
    ]),
    UserModule
  ],
  providers: [CartService],
  controllers: [CartController],
})
export class CartModule {}
