import mongoose, { Schema, type Document } from 'mongoose';

export interface IAnalysisSettings extends Document {
  key: string;
  highAccessMaxKm: number;
  moderateAccessMaxKm: number;
  underservedDistanceKm: number;
  highDemandPopThreshold: number;
  minFacilitySeparationKm: number;
  recommendationRadiusKm: number;
  updatedBy: string;
  updatedAt: Date;
}

const AnalysisSettingsSchema = new Schema<IAnalysisSettings>(
  {
    key: { type: String, default: 'default', unique: true },
    highAccessMaxKm: { type: Number, default: 5, min: 0.5 },
    moderateAccessMaxKm: { type: Number, default: 10, min: 1 },
    underservedDistanceKm: { type: Number, default: 8, min: 1 },
    highDemandPopThreshold: { type: Number, default: 15000, min: 100 },
    minFacilitySeparationKm: { type: Number, default: 5, min: 0.5 },
    recommendationRadiusKm: { type: Number, default: 8, min: 1 },
    updatedBy: { type: String, default: 'system' },
  },
  { timestamps: true }
);

export const AnalysisSettings = mongoose.model<IAnalysisSettings>(
  'AnalysisSettings',
  AnalysisSettingsSchema
);
