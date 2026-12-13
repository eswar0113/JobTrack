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

const router = Router()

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
