import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cart } from './cart.schema';
import { Model, Types } from 'mongoose';
import { UserService } from 'src/auth/user/user.service';

@Injectable()
export class CartService {
  constructor(
    @InjectModel(Cart.name)
    private cartModel: Model<Cart>,
    private userService: UserService,
  ) {}

  async addToCart(publicId: string, productId: string, quantity: number) {
    const user = await this.userService.findByPublicId(publicId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const product = await this.cartModel.db
      .model('Product')
      .findById(productId);

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    let cart = await this.cartModel.findOne({ userId: user._id });

    if (!cart) {
      cart = new this.cartModel({
        userId: user._id,
        items: [],
      });
    }

    const item = cart.items.find(
      (i) => i.productId.toString() === productId,
    );

    if (item) {
      const newQuantity = item.quantity + quantity;

      if (product.stock < newQuantity) {
        throw new BadRequestException(
          `สินค้าเหลือ ${product.stock} ชิ้น`,
        );
      }

      item.quantity = newQuantity;
    } else {
      if (product.stock < quantity) {
        throw new BadRequestException(
          `สินค้าเหลือ ${product.stock} ชิ้น`,
        );
      }

      cart.items.push({
        productId: new Types.ObjectId(productId),
        quantity,
      });
    }

    await cart.save();

    return cart.populate({
      path: 'items.productId',
      strictPopulate: false,
    });
  }

  async getCart(publicId: string) {
    const user = await this.userService.findByPublicId(publicId);

    if (!user) {
      return { items: [] };
    }

    let cart = await this.cartModel.findOne({ userId: user._id });

    if (!cart) {
      return { items: [] };
    }

    // 🔥 ดึง product ทีเดียว (เร็วกว่า loop ยิง DB ทีละตัว)
    const productIds = cart.items.map((i) => i.productId);

    const products = await this.cartModel.db
      .model('Product')
      .find({ _id: { $in: productIds } });

    const validIds = new Set(products.map((p) => p._id.toString()));

    // 🔥 ลบ item ที่ product หาย
    cart.items = cart.items.filter((i) =>
      validIds.has(i.productId.toString()),
    );

    await cart.save();

    return cart.populate({
      path: 'items.productId',
      strictPopulate: false,
    });
  }

  async updateQuantity(
    publicId: string,
    productId: string,
    quantity: number,
  ) {
    const user = await this.userService.findByPublicId(publicId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const cart = await this.cartModel.findOne({ userId: user._id });

    if (!cart) {
      throw new NotFoundException('Cart not found');
    }

    const item = cart.items.find(
      (i) => i.productId.toString() === productId,
    );

    if (!item) {
      throw new NotFoundException('Item not found in cart');
    }

    if (quantity <= 0) {
      cart.items = cart.items.filter(
        (i) => i.productId.toString() !== productId,
      );
    } else {
      const product = await this.cartModel.db
        .model('Product')
        .findById(productId);

      if (!product) {
        throw new NotFoundException('Product not found');
      }

      if (product.stock < quantity) {
        throw new BadRequestException(
          `สินค้าเหลือ ${product.stock} ชิ้น`,
        );
      }

      item.quantity = quantity;
    }

    await cart.save();

    return cart.populate({
      path: 'items.productId',
      strictPopulate: false,
    });
  }

  async removeItem(publicId: string, productId: string) {
    const user = await this.userService.findByPublicId(publicId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const cart = await this.cartModel.findOne({ userId: user._id });

    if (!cart) {
      throw new NotFoundException('Cart not found');
    }

    cart.items = cart.items.filter(
      (i) => i.productId.toString() !== productId,
    );

    await cart.save();

    return cart.populate({
      path: 'items.productId',
      strictPopulate: false,
    });
  }

  async clearCart(publicId: string) {
    const user = await this.userService.findByPublicId(publicId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const cart = await this.cartModel.findOne({ userId: user._id });

    if (!cart) {
      return { items: [] };
    }

    cart.items = [];

    await cart.save();

    return cart.populate({
      path: 'items.productId',
      strictPopulate: false,
    });
  }
}