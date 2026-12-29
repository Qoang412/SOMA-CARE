import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  HydratedDocument,
  Schema as MongooseSchema,
  Types,
} from 'mongoose';

export enum AttendanceStatus {
  PRESENT = 'present',
  ABSENT = 'absent',
  LATE = 'late',
}

export type AttendanceDocument = HydratedDocument<Attendance>;

@Schema({ timestamps: true })
export class Attendance {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Student',
    required: true,
  })
  studentId: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'School',
    required: true,
  })
  schoolId: Types.ObjectId;

  // Stored as YYYY-MM-DD to represent the school's attendance date.
  @Prop({ required: true, match: /^\d{4}-\d{2}-\d{2}$/ })
  date: string;

  @Prop({
    required: true,
    enum: AttendanceStatus,
  })
  status: AttendanceStatus;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  recordedBy: Types.ObjectId;
}

export const AttendanceSchema =
  SchemaFactory.createForClass(Attendance);

// Prevent duplicate attendance for a student on the same school day.
AttendanceSchema.index(
  { schoolId: 1, studentId: 1, date: 1 },
  { unique: true },
);
