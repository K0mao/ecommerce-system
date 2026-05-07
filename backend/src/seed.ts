import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product } from './products/product.schema';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const productModel = app.get<Model<Product>>(getModelToken(Product.name));

  await productModel.deleteMany({});
  const products = Array.from({ length: 20 }).map((_, i) => ({
    name: `Product ${i + 1}`,
    price: 1000 + i * 100,
    description: 'Demo Product',
    imge: 'https://picsum.photos/300/200',
    stock: 10,
  }));
  await productModel.insertMany(products);
  console.log('20 products inserted');

  await app.close();
}
bootstrap();
