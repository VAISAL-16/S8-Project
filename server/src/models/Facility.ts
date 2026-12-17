import mongoose, { Schema, type Document } from 'mongoose';

export type FacilityType = 'Hospital' | 'PHC' | 'CHC' | 'SubCentre';

export interface IFacility extends Document {
  name: string;
  type: FacilityType;
  district: string;
  block: string;
  address: string;
  contact: string;
  beds: number;
  doctors: number;
  services: string[];
  operationalHours: string;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const FacilitySchema = new Schema<IFacility>(
  {
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['Hospital', 'PHC', 'CHC', 'SubCentre'],
      required: true,
    },
    district: { type: String, required: true, trim: true },
    block: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    contact: { type: String, default: 'N/A', trim: true },
    beds: { type: Number, default: 10, min: 0 },
    doctors: { type: Number, default: 2, min: 0 },
    services: { type: [String], default: ['OPD', 'Primary Care'] },
    operationalHours: { type: String, default: '9:00 AM - 5:00 PM' },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (coords: number[]) =>
            coords.length === 2 &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90,
          message: 'Coordinates must be [longitude, latitude] within valid WGS84 bounds',
        },
      },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

FacilitySchema.index({ location: '2dsphere' });
FacilitySchema.index({ district: 1, block: 1, type: 1 });

export const Facility = mongoose.model<IFacility>('Facility', FacilitySchema);
