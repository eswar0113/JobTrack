import { Router } from 'express'
import {
  createApplication,
  deleteApplication,
  getApplication,
  getApplicationStats,
  listApplications,
  updateApplication,
  updateApplicationStatus,
} from '../controllers/applicationController.js'
import { requireAuth } from '../middleware/requireAuth.js'

const router = Router()

router.use(requireAuth)
router.get('/stats', getApplicationStats)
router.route('/').get(listApplications).post(createApplication)
router.patch('/:id/status', updateApplicationStatus)
router
  .route('/:id')
  .get(getApplication)
  .put(updateApplication)
  .patch(updateApplication)
  .delete(deleteApplication)

export default router
