import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  HydratedDocument,
  Schema as MongooseSchema,
  Types,
} from 'mongoose';

import { SchoolStatus } from '../enums/school-status.enum.js';

export type SchoolDocument = HydratedDocument<School>;

@Schema({ timestamps: true })
export class School {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
  })
  schoolCode: string;

  @Prop({ required: true, trim: true })
  address: string;

  @Prop({
    required: true,
    lowercase: true,
    trim: true,
  })
  contactEmail: string;

  @Prop({ required: true, trim: true })
  phone: string;

  @Prop({
    type: String,
    required: true,
    enum: SchoolStatus,
    default: SchoolStatus.PENDING,
  })
  status: SchoolStatus;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  registeredBy: Types.ObjectId;

  @Prop({ default: true })
  isActive: boolean;
}

export const SchoolSchema = SchemaFactory.createForClass(School);
