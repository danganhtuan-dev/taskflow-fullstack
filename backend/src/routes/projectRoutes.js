const express = require('express');
const {
  getProjects,
  createProject,
  getProjectById,
  updateProject,
  addProjectMember,
  removeProjectMember,
  deleteProject
} = require('../controllers/projectController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createProjectRules, updateProjectRules, memberProjectRules } = require('../validators/projectValidators');

const router = express.Router();

router.use(protect);
router.get('/', getProjects);
router.post('/', authorize('Admin', 'Manager'), createProjectRules, validate, createProject);
router.get('/:id', getProjectById);
router.patch('/:id', updateProjectRules, validate, updateProject);
router.post('/:id/members', memberProjectRules, validate, addProjectMember);
router.delete('/:id/members/:userId', removeProjectMember);
router.delete('/:id', deleteProject);

module.exports = router;
