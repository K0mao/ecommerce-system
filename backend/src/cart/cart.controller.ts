import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Request,
  UseGuards,
  Patch,
  Req,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @UseGuards(AuthGuard('jwt'))
  @Post()
  addToCart(@Request() req, @Body() body: any) {
    return this.cartService.addToCart(
      req.user.publicId,
      body.productId,
      body.quantity,
    );
  }
  @UseGuards(AuthGuard('jwt'))
  @Get()
  getCart(@Request() req) {
    return this.cartService.getCart(req.user.publicId);
  }

  @UseGuards(AuthGuard('jwt'))
  @Patch('update')
  updateQuantity(
    @Request() req,
    @Body() body: { productId: string; quantity: number },
  ) {
    return this.cartService.updateQuantity(
      req.user.publicId,
      body.productId,
      body.quantity,
    );
  }
  @UseGuards(AuthGuard('jwt'))
  @Patch('remove')
  removeItem(@Request() req, @Body() body: { productId: string }) {
    return this.cartService.removeItem(req.user.publicId, body.productId);
  }
  @UseGuards(AuthGuard('jwt'))
  @Patch('clear')
  clearCart(@Request() req) {
    return this.cartService.clearCart(req.user.publicId);
  }
}
