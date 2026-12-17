import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type AccessibilityLevel = 'High' | 'Moderate' | 'Low';

export interface IVillageAccessibility {
  nearestFacilityId?: Types.ObjectId | null;
  nearestFacilityName: string;
  nearestFacilityType: string;
  nearestFacilityCoords: [number, number];
  distanceKm: number;
  nearestHospitalId?: Types.ObjectId | null;
  nearestHospitalName?: string | null;
  hospitalDistanceKm?: number | null;
  facilitiesWithin5km: number;
  facilitiesWithin10km: number;
  level: AccessibilityLevel;
  isUnderserved: boolean;
  underservedScore: number;
  demandRatio: number;
  reasons: string[];
  analyzedAt?: Date;
}

export interface IVillage extends Document {
  name: string;
  district: string;
  block: string;
  population: number;
  households: number;
  areaSqKm: number;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  boundary?: {
    type: 'Polygon';
    coordinates: number[][][];
  };
  accessibility?: IVillageAccessibility;
  createdAt: Date;
  updatedAt: Date;
}

const AccessibilitySchema = new Schema<IVillageAccessibility>(
  {
    nearestFacilityId: { type: Schema.Types.ObjectId, ref: 'Facility', default: null },
    nearestFacilityName: { type: String, default: '' },
    nearestFacilityType: { type: String, default: '' },
    nearestFacilityCoords: { type: [Number], default: [] },
    distanceKm: { type: Number, default: 0 },
    nearestHospitalId: { type: Schema.Types.ObjectId, ref: 'Facility', default: null },
    nearestHospitalName: { type: String, default: null },
    hospitalDistanceKm: { type: Number, default: null },
    facilitiesWithin5km: { type: Number, default: 0 },
    facilitiesWithin10km: { type: Number, default: 0 },
    level: { type: String, enum: ['High', 'Moderate', 'Low'], default: 'Moderate' },
    isUnderserved: { type: Boolean, default: false },
    underservedScore: { type: Number, default: 0 },
    demandRatio: { type: Number, default: 0 },
    reasons: { type: [String], default: [] },
    analyzedAt: { type: Date },
  },
  { _id: false }
);

const VillageSchema = new Schema<IVillage>(
  {
    name: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    block: { type: String, required: true, trim: true },
    population: { type: Number, required: true, min: 0 },
    households: { type: Number, default: 0, min: 0 },
    areaSqKm: { type: Number, default: 12, min: 0.1 },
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
    boundary: {
      type: {
        type: String,
        enum: ['Polygon'],
      },
      coordinates: {
        type: [[[Number]]],
      },
    },
    accessibility: { type: AccessibilitySchema, default: undefined },
  },
  { timestamps: true }
);

VillageSchema.index({ location: '2dsphere' });
VillageSchema.index({ district: 1, block: 1 });

export const Village = mongoose.model<IVillage>('Village', VillageSchema);
