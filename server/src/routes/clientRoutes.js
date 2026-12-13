const router = require("express").Router();
const { protect } = require("../middleware/auth");
const crud = require("../controllers/clientController");
const matches = require("../controllers/matchController");

router.use(protect);

router.get("/", crud.list);
router.post("/", crud.create);
router.get("/:id", crud.getOne);
router.put("/:id", crud.update);
router.delete("/:id", crud.remove);
router.get("/:id/matches", matches.forClient);

module.exports = router;
