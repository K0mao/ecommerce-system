import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../schemas/user.schema';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async findByPublicId(publicId: string) {
    return this.userModel.findOne({ publicId });
  }

  async findByEmail(email: string) {
    return this.userModel.findOne({ email });
  }

  async findByUserName(username: string) {
    return this.userModel.findOne({ username });
  }

  async create(data: any) {
    const newUser = new this.userModel(data);
    return newUser.save();
  }

  async findByUsernameWithPassword(username: string) {
    return this.userModel.findOne({ username }).select('+password');
  }

  async findByIdWithRefreshToken(publicId: string) {
    return this.userModel.findOne({ publicId }).select('+refreshToken');
  }

  async updateRefreshToken(userId: string, hashRefreshToken: string) {
    await this.userModel.updateOne(
      { _id: userId },
      { $set: { refreshToken: hashRefreshToken } },
    );
  }

  async clearRefreshToken(userId: string) {
    await this.userModel.updateOne(
      { _id: userId },
      { $unset: { refreshToken: 1 } },
    );
  }
}
