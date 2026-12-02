// Allows only some roles. Usage:  router.get("/", protect, allowRoles("admin"), handler)
function allowRoles(...roles) {
  return function (req, res, next) {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: "You are not allowed to access this resource" });
    }
    next();
  };
}

module.exports = { allowRoles };
