import { Router, type Request, type Response } from 'express';
import { isValidObjectId, type FilterQuery } from 'mongoose';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { Facility, type IFacility } from '../models/Facility.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (request: Request, response: Response) => {
  const { type, district, block, search } = request.query;
  const filter: FilterQuery<IFacility> = { isActive: true };

  if (typeof type === 'string' && type) filter.type = type;
  if (typeof district === 'string' && district) filter.district = district;
  if (typeof block === 'string' && block) filter.block = block;
  if (typeof search === 'string' && search.trim()) {
    filter.name = { $regex: search.trim(), $options: 'i' };
  }

  const facilities = await Facility.find(filter).sort({ name: 1 }).lean();
  response.json({ data: facilities });
});

router.post('/', requireRole('admin'), async (request: Request, response: Response) => {
  const facility = await Facility.create(request.body);
  response.status(201).json({ data: facility });
});

router.patch('/:id', requireRole('admin'), async (request: Request, response: Response) => {
  if (!isValidObjectId(request.params.id)) {
    response.status(400).json({ error: 'Invalid facility ID' });
    return;
  }

  const facility = await Facility.findByIdAndUpdate(
    request.params.id,
    request.body,
    { new: true, runValidators: true },
  );

  if (!facility) {
    response.status(404).json({ error: 'Facility not found' });
    return;
  }

  response.json({ data: facility });
});

router.delete('/:id', requireRole('admin'), async (request: Request, response: Response) => {
  if (!isValidObjectId(request.params.id)) {
    response.status(400).json({ error: 'Invalid facility ID' });
    return;
  }

  const facility = await Facility.findByIdAndDelete(request.params.id);
  if (!facility) {
    response.status(404).json({ error: 'Facility not found' });
    return;
  }

  response.status(204).end();
});

export default router;