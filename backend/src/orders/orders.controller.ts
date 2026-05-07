import { Controller, Post, Body, Get, Param, Req, Patch} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from 'src/dto/create-orders.dto';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AdminGuard } from 'src/common/guard/admin.guard';
import { OrderStatus } from './order.schema';
@Controller('orders')
export class OrdersController {
    constructor(private readonly ordersService: OrdersService){}

    @UseGuards(AuthGuard('jwt'))
    @Post()
    create(@Body() body: CreateOrderDto){
        return this.ordersService.createOrder(body)
    }
    @UseGuards(AuthGuard('jwt'), AdminGuard)
    @Get()
    getOrders(){
        return this.ordersService.findAll()
    }

    @UseGuards(AuthGuard('jwt'), AdminGuard)
    @Get('recent')
    getRecentOrders(){
        return this.ordersService.getRecentOrders()
    }
    @UseGuards(AuthGuard('jwt'))
    @Get('my')
    getMyOrders(@Req() req: any){
        return this.ordersService.findByUser(req.user.publicId)
    }

    @UseGuards(AuthGuard('jwt'))
    @Post('checkout')
    checkout(
        @Req() req: {user: {publicId: string}},
        @Body() body: {address: string}
    ){
        try{
            return this.ordersService.checkout(
                req.user.publicId,
                body.address
            )
        } catch (err){
            throw err
        }
    }

    @UseGuards(AuthGuard('jwt'), AdminGuard)
    @Patch(':orderId/status')
    updateStatus(@Param('orderId') orderId: string, @Body('status') status: OrderStatus){
        return this.ordersService.updateStatus(orderId, status)
    }

    @UseGuards(AuthGuard('jwt'))
    @Get(':id')
    getOrderById(@Param('id') id: string, @Req() req: any){
        return this.ordersService.getOrderById(id, req.user.publicId)
    }


    // @UseGuards(AuthGuard('jwt'))
    // @Get('user/:publicId')
    // ดูออเดอร์ตาม publicId ของผู้ใช้
    // getUserOrderes(@Param('publicId') userId: string){
    //     return this.ordersService.findByUser(userId)
    // }
    
}

