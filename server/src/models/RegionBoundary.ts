import mongoose, { Schema, type Document } from 'mongoose';

export interface IRegionBoundary extends Document {
  name: string;
  level: 'District' | 'Block';
  district: string;
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  };
}

const RegionBoundarySchema = new Schema<IRegionBoundary>(
  {
    name: { type: String, required: true, trim: true },
    level: { type: String, enum: ['District', 'Block'], required: true },
    district: { type: String, required: true, trim: true },
    geometry: {
      type: {
        type: String,
        enum: ['Polygon', 'MultiPolygon'],
        required: true,
      },
      coordinates: { type: Schema.Types.Mixed, required: true },
    },
  },
  { timestamps: true }
);

RegionBoundarySchema.index({ district: 1, level: 1, name: 1 }, { unique: true });

export const RegionBoundary = mongoose.model<IRegionBoundary>('RegionBoundary', RegionBoundarySchema);
