// Handles file uploads with Multer.
// - Donor photo   (field name "photo")           : JPG/PNG, max 2 MB
// - Hospital licence (field name "licenceFile")  : PDF only, max 5 MB
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");

// Where to save the file and what to name it
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    if (file.fieldname === "photo") {
      cb(null, path.join(__dirname, "..", "uploads", "photos"));
    } else {
      cb(null, path.join(__dirname, "..", "uploads", "licences"));
    }
  },
  filename: function (req, file, cb) {
    // Safe random filename, so the user's filename is never used
    const randomName = crypto.randomBytes(16).toString("hex");
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, randomName + extension);
  },
});

// Check file type
function fileFilter(req, file, cb) {
  const extension = path.extname(file.originalname).toLowerCase();

  if (file.fieldname === "photo") {
    const okType = file.mimetype === "image/jpeg" || file.mimetype === "image/png";
    const okExtension = [".jpg", ".jpeg", ".png"].includes(extension);
    if (okType && okExtension) return cb(null, true);
    return cb(new Error("Profile photo must be a JPG or PNG image"));
  }

  if (file.fieldname === "licenceFile") {
    if (file.mimetype === "application/pdf" && extension === ".pdf") return cb(null, true);
    return cb(new Error("Licence document must be a PDF file"));
  }

  cb(new Error("Unexpected file field"));
}

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB hard limit (photo checked again below)
});

const uploadFields = upload.fields([
  { name: "photo", maxCount: 1 },
  { name: "licenceFile", maxCount: 1 },
]);

// Wrapper so upload errors return a clean JSON message
function handleUpload(req, res, next) {
  uploadFields(req, res, function (error) {
    if (error) {
      return res.status(400).json({ message: error.message, errors: { file: error.message } });
    }

    // Photo must be max 2 MB
    if (req.files && req.files.photo && req.files.photo[0].size > 2 * 1024 * 1024) {
      return res.status(400).json({
        message: "Profile photo must be smaller than 2 MB",
        errors: { photo: "Profile photo must be smaller than 2 MB" },
      });
    }
    next();
  });
}

module.exports = { handleUpload };
