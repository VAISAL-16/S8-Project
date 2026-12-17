import { distance, point } from '@turf/turf';
import { Router } from 'express';
import { AnalysisSettings } from '../models/AnalysisSettings.js';
import { Facility } from '../models/Facility.js';
import { Village } from '../models/Village.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/dashboard', async (_request, response) => {
  try {
    const [facilities, villages, savedSettings] = await Promise.all([
      Facility.find({ isActive: true }).select('name type district block address location beds doctors').lean(),
      Village.find().select('name district block population households location').lean(),
      AnalysisSettings.findOne({ key: 'default' }).lean(),
    ]);

    const settings = {
      highAccessMaxKm: savedSettings?.highAccessMaxKm ?? 5,
      moderateAccessMaxKm: savedSettings?.moderateAccessMaxKm ?? 10,
      underservedDistanceKm: savedSettings?.underservedDistanceKm ?? 8,
      highDemandPopThreshold: savedSettings?.highDemandPopThreshold ?? 15000,
      minFacilitySeparationKm: savedSettings?.minFacilitySeparationKm ?? 5,
      recommendationRadiusKm: savedSettings?.recommendationRadiusKm ?? 8,
    };

    const facilityPoints = facilities.map((facility) => ({
      id: facility._id.toString(),
      name: facility.name,
      type: facility.type,
      district: facility.district,
      block: facility.block,
      address: facility.address,
      coordinates: facility.location.coordinates as [number, number],
      beds: facility.beds,
      doctors: facility.doctors,
    }));

    const villagePoints = villages.map((village) => {
      const coordinates = village.location.coordinates as [number, number];
      const origin = point(coordinates);
      let nearestDistanceKm = Number.POSITIVE_INFINITY;
      let nearestFacility: (typeof facilityPoints)[number] | null = null;
      let facilitiesWithin5km = 0;
      let facilitiesWithin10km = 0;

      for (const facility of facilityPoints) {
        const facilityDistanceKm = distance(origin, point(facility.coordinates), { units: 'kilometers' });
        if (facilityDistanceKm < nearestDistanceKm) {
          nearestDistanceKm = facilityDistanceKm;
          nearestFacility = facility;
        }
        if (facilityDistanceKm <= 5) facilitiesWithin5km += 1;
        if (facilityDistanceKm <= 10) facilitiesWithin10km += 1;
      }

      const level = Number.isFinite(nearestDistanceKm)
        ? nearestDistanceKm <= settings.highAccessMaxKm
          ? 'High'
          : nearestDistanceKm <= settings.moderateAccessMaxKm
            ? 'Moderate'
            : 'Low'
        : 'Unanalyzed';
      const isUnderserved = Number.isFinite(nearestDistanceKm) && (
        nearestDistanceKm > settings.underservedDistanceKm ||
        (village.population >= settings.highDemandPopThreshold && nearestDistanceKm > settings.highAccessMaxKm)
      );

      return {
        id: village._id.toString(),
        name: village.name,
        district: village.district,
        block: village.block,
        population: village.population,
        coordinates,
        nearestDistanceKm: Number.isFinite(nearestDistanceKm) ? nearestDistanceKm : null,
        nearestFacilityName: nearestFacility?.name ?? null,
        facilitiesWithin5km,
        facilitiesWithin10km,
        level,
        isUnderserved,
      };
    });

    const populationTotal = villagePoints.reduce((total, village) => total + village.population, 0);
    const underservedVillages = villagePoints
      .filter((village) => village.isUnderserved)
      .sort((left, right) => (right.nearestDistanceKm ?? 0) - (left.nearestDistanceKm ?? 0));
    const measuredVillages = villagePoints.filter((village) => village.nearestDistanceKm !== null);
    const totalDistance = measuredVillages.reduce((total, village) => total + (village.nearestDistanceKm ?? 0), 0);
    const coveredPopulation = measuredVillages
      .filter((village) => (village.nearestDistanceKm ?? Number.POSITIVE_INFINITY) <= settings.underservedDistanceKm)
      .reduce((total, village) => total + village.population, 0);

    const facilityTypes = ['Hospital', 'PHC', 'CHC', 'SubCentre'] as const;
    const facilityDistribution = facilityTypes.map((type) => ({
      type,
      count: facilityPoints.filter((facility) => facility.type === type).length,
    }));
    const accessibilityDistribution = ['High', 'Moderate', 'Low', 'Unanalyzed'].map((level) => ({
      level,
      count: villagePoints.filter((village) => village.level === level).length,
    }));

    const regionalMap = new Map<string, {
      district: string;
      block: string;
      villages: number;
      population: number;
      underservedVillages: number;
      underservedPopulation: number;
      facilityCount: number;
      totalDistanceKm: number;
      measuredVillageCount: number;
    }>();

    for (const village of villagePoints) {
      const key = `${village.district}\u0000${village.block}`;
      const region = regionalMap.get(key) ?? {
        district: village.district,
        block: village.block,
        villages: 0,
        population: 0,
        underservedVillages: 0,
        underservedPopulation: 0,
        facilityCount: 0,
        totalDistanceKm: 0,
        measuredVillageCount: 0,
      };
      region.villages += 1;
      region.population += village.population;
      if (village.isUnderserved) {
        region.underservedVillages += 1;
        region.underservedPopulation += village.population;
      }
      if (village.nearestDistanceKm !== null) {
        region.totalDistanceKm += village.nearestDistanceKm;
        region.measuredVillageCount += 1;
      }
      regionalMap.set(key, region);
    }

    for (const facility of facilityPoints) {
      const key = `${facility.district}\u0000${facility.block}`;
      const region = regionalMap.get(key);
      if (region) region.facilityCount += 1;
    }

    const regionalComparison = Array.from(regionalMap.values())
      .map((region) => ({
        district: region.district,
        block: region.block,
        villages: region.villages,
        population: region.population,
        underservedVillages: region.underservedVillages,
        underservedPopulation: region.underservedPopulation,
        facilityCount: region.facilityCount,
        averageDistanceKm: region.measuredVillageCount
          ? region.totalDistanceKm / region.measuredVillageCount
          : null,
      }))
      .sort((left, right) => right.underservedPopulation - left.underservedPopulation);

    const recommendations = underservedVillages
      .filter((candidate) => facilityPoints.every((facility) => (
        distance(point(candidate.coordinates), point(facility.coordinates), { units: 'kilometers' }) >= settings.minFacilitySeparationKm
      )))
      .map((candidate) => {
        const impactedVillages = villagePoints.filter((village) => (
          distance(point(candidate.coordinates), point(village.coordinates), { units: 'kilometers' }) <= settings.recommendationRadiusKm
        ));
        const newlyCoveredPopulation = impactedVillages
          .filter((village) => (village.nearestDistanceKm ?? Number.POSITIVE_INFINITY) > settings.underservedDistanceKm)
          .filter((village) => distance(point(candidate.coordinates), point(village.coordinates), { units: 'kilometers' }) <= settings.underservedDistanceKm)
          .reduce((total, village) => total + village.population, 0);
        const nearestExistingFacilityKm = facilityPoints.length
          ? Math.min(...facilityPoints.map((facility) => distance(
              point(candidate.coordinates),
              point(facility.coordinates),
              { units: 'kilometers' },
            )))
          : null;
        const servedPopulation = impactedVillages.reduce((total, village) => total + village.population, 0);

        return {
          label: `Near ${candidate.name}`,
          district: candidate.district,
          block: candidate.block,
          coordinates: candidate.coordinates,
          suggestedFacilityType: servedPopulation >= settings.highDemandPopThreshold ? 'CHC' : 'PHC',
          nearbyVillages: impactedVillages.length,
          servedPopulation,
          newlyCoveredPopulation,
          nearestExistingFacilityKm,
        };
      })
      .sort((left, right) => right.newlyCoveredPopulation - left.newlyCoveredPopulation || right.servedPopulation - left.servedPopulation)
      .slice(0, 5);

    response.json({
      data: {
        settings,
        summary: {
          totalFacilities: facilityPoints.length,
          totalVillages: villagePoints.length,
          totalPopulation: populationTotal,
          underservedVillages: underservedVillages.length,
          underservedPopulation: underservedVillages.reduce((total, village) => total + village.population, 0),
          populationCoveredPercent: populationTotal ? (coveredPopulation / populationTotal) * 100 : null,
          averageDistanceKm: measuredVillages.length ? totalDistance / measuredVillages.length : null,
          highAccessVillages: villagePoints.filter((village) => village.level === 'High').length,
          moderateAccessVillages: villagePoints.filter((village) => village.level === 'Moderate').length,
          lowAccessVillages: villagePoints.filter((village) => village.level === 'Low').length,
        },
        facilities: facilityPoints,
        villages: villagePoints,
        facilityDistribution,
        accessibilityDistribution,
        underservedRegions: underservedVillages,
        populationDemand: [...villagePoints]
          .sort((left, right) => right.population - left.population)
          .slice(0, 8),
        recommendations,
        regionalComparison,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load dashboard data.';
    response.status(500).json({ error: message });
  }
});

export default router;