import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Product } from './product.schema';
import { Model } from 'mongoose';
import { NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name)
    private productModel: Model<Product>,
  ) {}

  async create(data: any) {
    return this.productModel.create(data);
  }
  async findAll(page: number, limit: number, sort?: string, name?: string) {
    const skip = (page - 1) * limit;

    let sortOptions: any = { createdAt: -1 };
    if (sort) {
      sortOptions = {};
      const [field, order] = sort.startsWith('-')
        ? [sort.slice(1), -1]
        : [sort, 1];
      sortOptions[field] = order;
    }

    const filter: any = {};
    if (name) {
      filter.name = { $regex: name, $options: 'i' };
    }

    const [data, total] = await Promise.all([
      this.productModel.find(filter).sort(sortOptions).skip(skip).limit(limit),
      this.productModel.countDocuments(filter),
    ]);
    const totalPages = Math.ceil(total / limit);

    return {
      products: data,
      total,
      page,
      totalPages,
    };
  }

  async findOne(id: string) {
    const product = await this.productModel.findById(id)
  if(!product){
    throw new NotFoundException('Product not found')
  }
    return product
  }
  async update(id: string, data: any) {
    const product = await this.productModel.findByIdAndUpdate(id, data, {
      new: true,
    });
    if(!product){
      throw new NotFoundException('Product not found')
    }
    return product
  }
  async remove(id: string) {
  const product = await this.productModel.findByIdAndDelete(id);

  if (!product) {
    throw new NotFoundException('Product not found');
  }

  return { message: 'Product deleted successfully' };
}
}
