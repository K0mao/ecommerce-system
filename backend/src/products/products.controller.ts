import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ProductsService } from './products.service';
import { AdminGuard } from 'src/common/guard/admin.guard';
import { AuthGuard } from '@nestjs/passport';
import { CreateProductDto } from 'src/dto/product.dto';
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  getAll(
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Query('sort') sort: string,
    @Query('name') name: string,
  ) {
    return this.productsService.findAll(
      Number(page) || 1,
      Number(limit) || 8,
      sort,
      name,
    );
  }

  @Post()
  @UseGuards(AuthGuard('jwt'), AdminGuard)
  create(@Body() body: CreateProductDto) {
    return this.productsService.create(body);
  }
  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }
  @Put(':id')
  @UseGuards(AuthGuard('jwt'), AdminGuard)
  update(@Param('id') id: string, @Body() body: any) {
    return this.productsService.update(id, body);
  }
  @Delete(':id')
  @UseGuards(AuthGuard('jwt'), AdminGuard)
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }
}
