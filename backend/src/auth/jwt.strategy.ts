import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserService } from './user/user.service';
import { ConfigService } from '@nestjs/config';

interface JwtPayload {
  sub: string;
  username: string;
  role?: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private userService: UserService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: any) => {
          return req?.cookies?.accessToken;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_ACCESS_SECRET')!,
    });
  }
  async validate(payload: JwtPayload) {
    const user = await this.userService.findByPublicId(payload.sub);

    if (!user) {
      throw new UnauthorizedException();
    }
    // ส่งคืนข้อมูลครบจาก DB (password และ refreshToken ถูก exclude ด้วย select: false ใน Schema)
    return user.toObject();
  }
}
