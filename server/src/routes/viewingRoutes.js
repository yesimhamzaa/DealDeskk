const router = require("express").Router();
const { protect } = require("../middleware/auth");
const crud = require("../controllers/viewingController");

router.use(protect);

router.get("/", crud.list);
router.post("/", crud.create);
router.get("/:id", crud.getOne);
router.put("/:id", crud.update);
router.delete("/:id", crud.remove);

module.exports = router;
