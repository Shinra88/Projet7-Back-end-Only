const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const multer = require("../middleware/multer-config");
const optiImage = require("../middleware/opti-Image");
const {
  readLimiter, writeLimiter, deleteLimiter, ratingLimiter,
} = require("../middleware/rate-limit");
const booksCtrl = require("../controllers/books");

router.get("/", readLimiter, booksCtrl.getAllBook);
router.post("/", writeLimiter, auth, multer, optiImage, booksCtrl.createBook);
router.get("/bestrating", readLimiter, booksCtrl.getBestBooks);
router.get("/:id", readLimiter, booksCtrl.getOneBook);
router.put("/:id", writeLimiter, auth, multer, optiImage, booksCtrl.modifyBook);
router.delete("/:id", deleteLimiter, auth, booksCtrl.deleteBook);
router.post("/:id/rating", ratingLimiter, auth, booksCtrl.postBookRating);

module.exports = router;
