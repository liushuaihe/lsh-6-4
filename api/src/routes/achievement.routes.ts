import { Router } from 'express';
import { achievementController } from '../controllers/achievement.controller.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticateToken, achievementController.getAchievements);
router.get('/stats', authenticateToken, achievementController.getStats);
router.get('/funding/projects', authenticateToken, achievementController.getFundingProjects);
router.get('/funding/projects/:id', authenticateToken, achievementController.getFundingProjectById);
router.get('/:achievementId/expenses', authenticateToken, achievementController.getExpensesByAchievementId);
router.post('/expenses', authenticateToken, achievementController.createExpenseItem);
router.put('/expenses/:id', authenticateToken, achievementController.updateExpenseItem);
router.delete('/expenses/:id', authenticateToken, achievementController.deleteExpenseItem);
router.post('/expenses/:id/submit', authenticateToken, achievementController.submitExpenseForReimbursement);
router.get('/:id', authenticateToken, achievementController.getAchievementById);
router.post('/', authenticateToken, achievementController.createAchievement);
router.put('/:id', authenticateToken, achievementController.updateAchievement);
router.delete('/:id', authenticateToken, achievementController.deleteAchievement);
router.post('/:id/submit', authenticateToken, achievementController.submitForReview);

export default router;
