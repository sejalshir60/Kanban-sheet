const router = require('express').Router();
const c = require('../controllers/taskController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const schemas = require('../validators/schemas');

// All task routes require a logged-in user
router.use(auth);

// /stats must be declared before /:id, otherwise "stats" would be read as an id
router.get('/stats', c.getStats);

router
  .route('/')
  .get(validate(schemas.listQuery, 'query'), c.getTasks)
  .post(validate(schemas.createTask), c.createTask);

router
  .route('/:id')
  .get(c.getTask)
  .put(validate(schemas.updateTask), c.updateTask)
  .delete(c.deleteTask);

router.patch('/:id/status', validate(schemas.updateStatus), c.updateStatus);

module.exports = router;
