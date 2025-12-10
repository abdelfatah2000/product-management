import { Router } from "express";
import { addAdmin } from "../controllers/user.controller";
import { authenticate, authorize } from "../middleware/auth";
import { validate } from "../middleware/validator";
import { addAdminSchema } from "../validators/user.validator";
import { UserRole } from "../enums";

const router = Router();

/**
 * @swagger
 * /api/users/add-admin:
 *   post:
 *     summary: Add a new admin
 *     tags: [User]
 *     parameters:
 *       - $ref: '#/components/parameters/langHeader'
 *     security:
 *       - bearerAuth: []
 *       - apiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: admin@gmail.com
 *               password:
 *                 type: string
 *                 example: password123
 *     responses:
 *       201:
 *         description: Admin added successfully
 *       400:
 *         description: Validation error or user already exists
 */
router.post(
  "/add-admin",
  authenticate,
  authorize(UserRole.ADMIN),
  validate({ body: addAdminSchema }),
  addAdmin
);

export default router;
