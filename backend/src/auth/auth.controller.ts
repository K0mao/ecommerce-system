import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Request,
  Res,
  UnauthorizedException
} from '@nestjs/common';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from '../dto/register.dto';
import { AuthGuard } from '@nestjs/passport';
import { UserService } from './user/user.service';
import { LoginDto } from 'src/dto/login.dto';
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
  ){}
  
  @Post('register')
  async register(
    @Body() data: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, refreshToken } = await this.authService.register(data);
    this.setCookies(res, accessToken, refreshToken)

    return { message: 'Register success' };
  }

  @Post('login')
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, refreshToken } = await this.authService.login(
      body.username,
      body.password,
    );

    this.setCookies(res, accessToken, refreshToken);

    return { message: 'Login success' };
  }
  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  getMe(@Request() req: any) {
    const { password, refreshToken, __v, ...user } = req.user;
    return user;
  }

  @Post('refresh')
  async refresh(
    @Request() req: any,
    @Res({ passthrough: true }) res: Response,
  ) {

    const refreshToken = req.cookies?.refreshToken;
    
    if(!refreshToken){
      throw new UnauthorizedException('No refresh token')
    }

    const { accessToken, refreshToken: newRefreshToken } =
      await this.authService.refreshToken(refreshToken);

    this.setCookies(res, accessToken, newRefreshToken);

    return { message: 'Token refreshed' };
  }
  

  private setCookies(res: Response, accessToken: string, refreshToken: string) {
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 1000 * 60 * 15,
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24 * 7,
    });
  }
  @Post('logout')
  async logout(@Request() req: any, @Res({passthrough: true}) res: Response){
    // ลอง clear refresh token จาก DB ถ้ามี user (best-effort)
    try {
      const refreshToken = req.cookies?.refreshToken;
      if (refreshToken) {
        // ดึง publicId จาก refresh token เพื่อ clear ใน DB
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        if (decoded?.sub) {
          await this.userService.clearRefreshToken(decoded.sub);
        }
      }
    } catch {
      // ignore — ถ้า token หมดอายุหรือ invalid ก็ข้าม
    }

    // ลบ cookies เสมอ ไม่ว่าจะเกิดอะไรขึ้น
    res.clearCookie('accessToken')
    res.clearCookie('refreshToken')
    return {message: 'Logout successful'}
  }
}
