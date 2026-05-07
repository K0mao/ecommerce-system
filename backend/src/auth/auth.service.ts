import { BadRequestException, Injectable } from '@nestjs/common';
import { RegisterDto } from '../dto/register.dto';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import { UserService } from './user/user.service';
import { ConfigService } from '@nestjs/config';
import { UserDocument } from './schemas/user.schema';
interface JwtPayload {
      sub: string;
      username: string;
      role: string;
    }

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  // สมัครสมาชิก
  async register(data: RegisterDto) {
    // console.log('STEP 1 - start');
    // ตรวจสอบอีเมล
    //console.log('data:', data);
    //console.log('email value:', data.email);
    const existingEmail = await this.userService.findByEmail(data.email);
    //console.log('STEP 2 - checked email');
    //console.log('existingEmailemail: ', existingEmail);
    if (existingEmail) {
      throw new BadRequestException('Email already exists');
    }
    // ตรวจสอบชื่อผู้ใช้
    const existingUsername = await this.userService.findByUserName(
      data.username,
    );
    if (existingUsername) {
      throw new BadRequestException('Username already exists');
    }
    //console.log('STEP 3 - before hash');
    // แฮชรหัสผ่าน
    const hashPassword = await bcrypt.hash(data.password, 10);
    //console.log('STEP 4 - after hash');
    // สร้างผู้ใช้
    const user = await this.userService.create({
      ...data,
      password: hashPassword,
    });
    //console.log('STEP 5 - after create');
    return this.generateTokens(user);
  }

  // เข้าสู่ระบบ
  async login(username: string, password: string) {
    const user = await this.userService.findByUsernameWithPassword(username);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.generateTokens(user);
  }

  // สร้าง Token และอัปเดต RefreshToken
  private async generateTokens(user: UserDocument) {
    const payload: JwtPayload = {
      sub: user.publicId,
      username: user.username,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: '15m',
    });
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: '7d',
    });
    const hashRefresh = await bcrypt.hash(refreshToken, 10);

    await this.userService.updateRefreshToken(user._id.toString(), hashRefresh);
    return { accessToken, refreshToken };
  }
  // ต่ออายุ Token
  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify<JwtPayload>(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });

      const user = await this.userService.findByIdWithRefreshToken(payload.sub);

      if (!user || !user.refreshToken) {
        throw new UnauthorizedException();
      }

      const isMatch = await bcrypt.compare(refreshToken, user.refreshToken);

      if (!isMatch) {
        throw new UnauthorizedException();
      }
      return this.generateTokens(user);
    } catch {
      throw new UnauthorizedException();
    }
  }
}
