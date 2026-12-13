const router = require("express").Router();
const { register, login, me, team, forgotPassword, resetPassword } = require("../controllers/authController");
const { protect, restrictTo } = require("../middleware/auth");

router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);
router.get("/me", protect, me);
router.get("/team", protect, restrictTo("manager"), team);

module.exports = router;
