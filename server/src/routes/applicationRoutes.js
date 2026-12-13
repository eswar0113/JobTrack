import { Router } from 'express'
import {
  createApplication,
  addApplicationActivity,
  deleteApplication,
  getApplication,
  getApplicationStats,
  getApplicationSuggestions,
  getUpcomingActivities,
  listApplications,
  updateApplication,
  updateApplicationStatus,
} from '../controllers/applicationController.js'
import { requireAuth } from '../middleware/requireAuth.js'

const router = Router()

router.use(requireAuth)
router.get('/upcoming', getUpcomingActivities)
router.get('/stats', getApplicationStats)
router.get('/suggestions', getApplicationSuggestions)
router.route('/').get(listApplications).post(createApplication)
router.post('/:id/activities', addApplicationActivity)
router.patch('/:id/status', updateApplicationStatus)
router
  .route('/:id')
  .get(getApplication)
  .put(updateApplication)
  .patch(updateApplication)
  .delete(deleteApplication)

export default router
