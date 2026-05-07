import { Injectable, Type } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { Order } from './order.schema';
import { CreateOrderDto } from 'src/dto/create-orders.dto';
import { Product } from 'src/products/product.schema';
import { Cart } from 'src/cart/cart.schema';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { OrderStatus } from './order.schema';
import { UserService } from 'src/auth/user/user.service';
import { Types } from 'mongoose';
type OrderItems = {
        productId: Types.ObjectId
        quantity: number
        price: number
      }
@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name)
    private orderModel: Model<Order>,

    @InjectModel(Product.name)
    private productModel: Model<Product>,

    @InjectModel(Cart.name)
    private cartModel: Model<Cart>,

    private userService: UserService
  ) {}

  async createOrder(data: CreateOrderDto) {
    for (const item of data.items) {
      const product = await this.productModel.findById(item.productId);
      if (!product) {
        throw new NotFoundException('Product not found');
      }
      if (product.stock < item.quantity) {
        throw new BadRequestException('Not enough stock');
      }
      product.stock -= item.quantity;
      await product.save();
    }
    return this.orderModel.create(data);
  }
  async findAll() {
    return this.orderModel.find()
      .populate('userId', 'username email firstName lastName')
      .populate('items.productId')
      .sort({ createdAt: -1 });
  }

  async findByUser(publicId: string) {
    const user = await this.userService.findByPublicId(publicId)
    if(!user){
      throw new NotFoundException('User not found')
    }
    return this.orderModel.find({userId: user._id}).populate('items.productId')
  }

  async updateStatus(orderId: string, status: OrderStatus){
    const order = await this.orderModel.findById(orderId)
    if(!order){
      throw new NotFoundException('Order not found')
    }
    order.status = status
    await order.save()
    return order
  }
  
  async checkout(publicId: string, address: string) {
      const user = await this.userService.findByPublicId(publicId)
      if(!user){
        throw new NotFoundException('User not found')
      }
      const name = `${user.firstName} ${user.lastName}`
      const phone = user.tel
      const cart = await this.cartModel.findOne({userId: user._id})
      if(!cart || cart.items.length === 0){
        throw new BadRequestException('Cart is empty')
      }
      const orderItems: OrderItems[] = []
      let total = 0
      
      for(const item of cart.items){
        const  product = await this.productModel.findById(item.productId)
        if(!product){
        throw new NotFoundException(`Product not found: ${item.productId}`)
      }
      if(product.stock < item.quantity){
        throw new BadRequestException(`สินค้า ${product.name} เหลือ ${product.stock} ชิ้น`)
      }
      product.stock -= item.quantity
      await product.save()

      const price = product.price
      total += price * item.quantity

      orderItems.push({
        productId: product._id as Types.ObjectId,
        quantity: item.quantity,
        price
      })
      }
      const order = new this.orderModel({
        userId: user._id,
        items: orderItems,
        total,
        name,
        phone,
        address,
        status: OrderStatus.PENDING
      })
      await order.save()

      cart.items = []
      await cart.save()
      
      return await order.populate('items.productId')
    }

    async getOrderById(orderId: string, publicId: string){
      const user = await this.userService.findByPublicId(publicId)
      const order = await this.orderModel.findById(orderId).populate('items.productId')
      if(!order){
        throw new NotFoundException('Oreder not found')
      }
      if(order.userId.toString() !== user?._id.toString()){
        throw new Error('Unauthorized')
      }
      return order
    }

    async getRecentOrders(){
      return this.orderModel.find().select('total status createdAt userId')
      .populate("userId", "firstName lastName").sort({createdAt: -1}).limit(5).lean()
    }

  }
    


    // โค้ดเก่า - สร้างออเดอร์จากตะกร้าโดยตรง
    // const user = await this.userService.findByPublicId(publicId)
    // if(!user){
    //   throw new NotFoundException('user not found')
    // }
    // const cart = await this.cartModel.findOne({userId: user._id})

    // if (!cart) {
    //   throw new NotFoundException('Cart not found');
    // }
    // const orderItems: any[] = [];
    // let total = 0;
    // for (const item of cart.items) {
    //   if (!item.productId) continue;

    //   const product = await this.productModel.findById(item.productId);

    //   if (!product) {
    //     throw new NotFoundException('Product not found');
    //   }

    //   if (product.stock < item.quantity) {
    //     throw new BadRequestException('Not enough stock');
    //   }

    //   product.stock -= item.quantity;
    //   await product.save();

    //   const price = product.price;
    //   total += price * item.quantity;

    //   orderItems.push({
    //     productId: item.productId,
    //     quantity: item.quantity,
    //     price,
    //   });
    // }

    // const order = new this.orderModel({
    //   userId: user._id,
    //   items: orderItems,
    //   total
    // });
    
    // cart.items = []
    // await cart.save()
    // await order.save();
    // return order;



