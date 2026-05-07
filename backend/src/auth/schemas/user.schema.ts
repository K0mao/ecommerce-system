import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, HydratedDocument } from 'mongoose';
import {v4 as uuidv4} from 'uuid'
export type UserDocument = HydratedDocument<User>;

@Schema()
class Address {
  @Prop({ required: true })
  province: string;

  @Prop({ required: true })
  district: string;

  @Prop({ required: true })
  subDistrict: string;

  @Prop({ required: true })
  postalCode: string;

  @Prop({ required: true })
  houseNumber: string;

  @Prop()
  other?: string;
}
const AddressSchema = SchemaFactory.createForClass(Address);
@Schema({ timestamps: true })
export class User {

  @Prop({default: () => `usr_${uuidv4()}`, unique: true})
  publicId: string;

  @Prop({ required: true, unique: true })
  username: string;

  @Prop({ required: true, select: false })
  password: string;

  @Prop({ required: true })
  firstName: string;

  @Prop({ required: true })
  lastName: string;

  @Prop({ required: true })
  tel: string;

  @Prop({ required: true, unique: true })
  email: string;

  @Prop({ type: [AddressSchema], default: [] })
  address: Address[];

  @Prop({ type: String, enum: ['user', 'admin'], default: 'user' })
  role: string;

  @Prop({ select: false })
  refreshToken?: string;
}

export const UserSchema = SchemaFactory.createForClass(User);
