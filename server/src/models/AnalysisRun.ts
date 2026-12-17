import mongoose, { Schema, type Document } from 'mongoose';

export interface IRecommendationItem {
  rank: number;
  label: string;
  targetDistrict: string;
  targetBlock: string;
  suggestedFacilityType: 'Hospital' | 'PHC' | 'CHC';
  coordinates: [number, number]; // [lng, lat]
  nearestExistingFacilityKm: number;
  underservedPopulationServed: number;
  newlyCoveredPopulation: number;
  avgDistanceReductionKm: number;
  impactedVillagesCount: number;
  impactedVillageNames: string[];
  impactScore: number;
  rationale: string;
}

export interface IAnalysisSummary {
  totalFacilities: number;
  totalVillages: number;
  totalPopulation: number;
  highAccessVillages: number;
  moderateAccessVillages: number;
  lowAccessVillages: number;
  underservedVillages: number;
  underservedPopulation: number;
  populationCoveredPercent: number;
  avgDistanceKm: number;
  maxDistanceKm: number;
}

export interface IAnalysisRun extends Document {
  runAt: Date;
  triggeredBy: string;
  settingsSnapshot: {
    highAccessMaxKm: number;
    moderateAccessMaxKm: number;
    underservedDistanceKm: number;
    highDemandPopThreshold: number;
    minFacilitySeparationKm: number;
    recommendationRadiusKm: number;
  };
  summary: IAnalysisSummary;
  recommendations: IRecommendationItem[];
}

const RecommendationItemSchema = new Schema<IRecommendationItem>(
  {
    rank: { type: Number, required: true },
    label: { type: String, required: true },
    targetDistrict: { type: String, required: true },
    targetBlock: { type: String, required: true },
    suggestedFacilityType: { type: String, enum: ['Hospital', 'PHC', 'CHC'], required: true },
    coordinates: { type: [Number], required: true },
    nearestExistingFacilityKm: { type: Number, required: true },
    underservedPopulationServed: { type: Number, required: true },
    newlyCoveredPopulation: { type: Number, required: true },
    avgDistanceReductionKm: { type: Number, required: true },
    impactedVillagesCount: { type: Number, required: true },
    impactedVillageNames: { type: [String], default: [] },
    impactScore: { type: Number, required: true },
    rationale: { type: String, required: true },
  },
  { _id: false }
);

const AnalysisRunSchema = new Schema<IAnalysisRun>(
  {
    runAt: { type: Date, default: Date.now },
    triggeredBy: { type: String, default: 'system' },
    settingsSnapshot: {
      highAccessMaxKm: Number,
      moderateAccessMaxKm: Number,
      underservedDistanceKm: Number,
      highDemandPopThreshold: Number,
      minFacilitySeparationKm: Number,
      recommendationRadiusKm: Number,
    },
    summary: {
      totalFacilities: Number,
      totalVillages: Number,
      totalPopulation: Number,
      highAccessVillages: Number,
      moderateAccessVillages: Number,
      lowAccessVillages: Number,
      underservedVillages: Number,
      underservedPopulation: Number,
      populationCoveredPercent: Number,
      avgDistanceKm: Number,
      maxDistanceKm: Number,
    },
    recommendations: { type: [RecommendationItemSchema], default: [] },
  },
  { timestamps: true }
);

export const AnalysisRun = mongoose.model<IAnalysisRun>('AnalysisRun', AnalysisRunSchema);
