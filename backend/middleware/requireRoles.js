/**
 * 基于 JWT 中角色字段的轻量授权中间件，用于补齐关键管理接口的服务端角色校验。
 */
const requireRoles = (...allowedRoles) => (req, res, next) => {
    const currentRole = req.user?.role;

    if (!currentRole || !allowedRoles.includes(currentRole)) {
        return res.status(403).json({ message: '无权限执行此操作' });
    }

    next();
};

module.exports = requireRoles;
