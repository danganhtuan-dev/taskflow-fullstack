const express = require('express');
const { getTasks, createTask, getTaskById, updateTask, deleteTask } = require('../controllers/taskController');
const { getTaskComments, createTaskComment } = require('../controllers/commentController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { taskRules, updateTaskRules } = require('../validators/taskValidators');
const { commentRules } = require('../validators/commentValidators');

const router = express.Router();

router.use(protect);
router.get('/', getTasks);
router.post('/', taskRules, validate, createTask);
router.get('/:taskId/comments', getTaskComments);
router.post('/:taskId/comments', commentRules, validate, createTaskComment);
router.get('/:id', getTaskById);
router.patch('/:id', updateTaskRules, validate, updateTask);
router.delete('/:id', deleteTask);

module.exports = router;
