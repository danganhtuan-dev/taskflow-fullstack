const Project = require('../models/Project');
const Task = require('../models/Task');
const Activity = require('../models/Activity');
const asyncHandler = require('../utils/asyncHandler');
const { getAccessibleProjectIds, buildActivityScope } = require('./activityController');

const countByField = (items, field, values) => values.reduce((acc, value) => {
  acc[value] = items.filter((item) => item[field] === value).length;
  return acc;
}, {});

const buildTaskQuery = async (user, accessibleProjectIds) => {
  if (user.role === 'Admin') return {};
  if (user.role === 'Member') return { assignedTo: user._id };
  return { project: { $in: accessibleProjectIds } };
};

const getDashboard = asyncHandler(async (req, res) => {
  const accessibleProjectIds = await getAccessibleProjectIds(req.user);
  const projectQuery = accessibleProjectIds ? { _id: { $in: accessibleProjectIds } } : {};
  const taskQuery = await buildTaskQuery(req.user, accessibleProjectIds || []);
  const activityQuery = await buildActivityScope(req.user);

  const [projects, tasks, recentActivities, recentTasks] = await Promise.all([
    Project.find(projectQuery).populate('owner', 'name email role').populate('members', 'name email role').sort({ createdAt: -1 }).limit(100),
    Task.find(taskQuery).populate('project', 'name status').populate('assignedTo', 'name email role').sort({ createdAt: -1 }).limit(500),
    Activity.find(activityQuery)
      .populate('actor', 'name email role')
      .populate('project', 'name')
      .populate('task', 'title')
      .sort({ createdAt: -1 })
      .limit(12),
    Task.find(taskQuery).populate('project', 'name').populate('assignedTo', 'name role').sort({ updatedAt: -1 }).limit(8)
  ]);

  const now = new Date();
  const overdue = tasks.filter((task) => task.dueDate && task.status !== 'Done' && new Date(task.dueDate) < now).length;

  const taskProgressByProject = projects.map((project) => {
    const projectTasks = tasks.filter((task) => task.project?._id?.toString() === project._id.toString());
    const done = projectTasks.filter((task) => task.status === 'Done').length;
    const progress = projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0;

    return {
      _id: project._id,
      name: project.name,
      status: project.status,
      totalTasks: projectTasks.length,
      doneTasks: done,
      progress
    };
  });

  res.json({
    success: true,
    stats: {
      totalProjects: projects.length,
      activeProjects: projects.filter((project) => project.status === 'Active').length,
      completedProjects: projects.filter((project) => project.status === 'Completed').length,
      archivedProjects: projects.filter((project) => project.status === 'Archived').length,
      totalTasks: tasks.length,
      overdueTasks: overdue,
      tasksByStatus: countByField(tasks, 'status', ['Todo', 'In Progress', 'Done']),
      tasksByPriority: countByField(tasks, 'priority', ['Low', 'Medium', 'High'])
    },
    projects: taskProgressByProject,
    recentActivities,
    recentTasks
  });
});

module.exports = { getDashboard };
