const express = require('express');
const { getUsers, getUserById, createUser, updateUser, deleteUser } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', authorize('Admin', 'Manager'), getUsers);
router.post('/', authorize('Admin'), createUser);
router.get('/:id', authorize('Admin', 'Manager'), getUserById);
router.patch('/:id', authorize('Admin'), updateUser);
router.delete('/:id', authorize('Admin'), deleteUser);

module.exports = router;
