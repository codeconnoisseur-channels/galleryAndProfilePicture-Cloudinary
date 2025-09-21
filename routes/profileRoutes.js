const router = require("express").Router();
const {
  addProfile,
  getAllProfiles,
  getOneProfile,
  updateProfile,
  deleteProfile,
} = require("../controllers/profileController");
const upload = require("../middleware/multer");

const uploadField = upload.fields([
  { name: "displayPicture", maxCount: 1 },
  { name: "gallery", maxCount: 8 },
]);

router.post("/profile", uploadField, addProfile);
router.get("/profile", getAllProfiles);
router.get("/profile/:id", getOneProfile);
router.patch("/profile/:id", uploadField, updateProfile);
router.delete("/profile", deleteProfile);

module.exports = router;
