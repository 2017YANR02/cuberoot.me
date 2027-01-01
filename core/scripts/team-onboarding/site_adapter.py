"""CubeRoot's existing super-admin endpoint controls the application role."""
from contextlib import contextmanager
from urllib.parse import quote
from site_http import Session


OPERATOR_FIELDS = ("## 站内账号 cuberoot.me（维护者邮箱登录）", "- 邮箱：", "- 密码：", "")


ADMIN_USERS = "/v1/auth/admin/users"


@contextmanager
def admin_session(operator, password):
    web = Session("api.cuberoot.me")
    web.headers["User-Agent"] = "CubeRoot/1.0 (team-onboarding)"
    auth = web.request("POST", "/v1/auth/email/password",
                       {"email": operator, "password": password})
    web.headers["Authorization"] = "Bearer " + auth["token"]
    try:
        if web.request("GET", ADMIN_USERS + "?pageSize=1")["canManageAdmins"] is not True:
            raise ValueError("owner required")
        yield web
    finally:
        web.headers.pop("Authorization", None)


def _verified_user(web, ctx):
    data = ctx.data
    path = ADMIN_USERS
    response = web.request("GET", path + "?q=" + quote(data["email"], safe=""))
    if response["canManageAdmins"] is not True:
        raise ValueError("owner required")
    if response.get("pagination", {}).get("total", len(response["users"])) != len(response["users"]):
        raise ValueError("incomplete search")
    user, = [u for u in response["users"] if any(
        i["provider"] == "email" and i["verifiedAt"] and
        i["providerUid"].lower() == data["email"].lower() for i in u["identities"])]
    if (user["isRootAdmin"] is not False or user["displayName"] != data["name"]
            or type(user["id"]) is not int or user["id"] <= 0 or type(user["isAdmin"]) is not bool):
        raise ValueError("check verified user")
    if ctx.record.get("siteUser", str(user["id"])) != str(user["id"]):
        raise ValueError("website account changed")
    return user


def verified_user(web, ctx):
    user = _verified_user(web, ctx)
    ctx.webID = str(user["id"])
    return user


def audit(web, ctx):
    try:
        user = _verified_user(web, ctx)
    except (ValueError, KeyError, TypeError, AttributeError):
        return "manual", "请核对唯一的已验证工作邮箱、显示名及原账号。超级管理员不参与补录", {}
    uid = str(user["id"])
    if not user["isAdmin"]:
        return "missing", f"用户 #{uid} 已验证工作邮箱，尚无网站管理员权限", {}
    return "existing", f"用户 #{uid} 已是网站管理员，保留原权限", {"siteUser": uid}


def execute(web, ctx, apply):
    user = verified_user(web, ctx)
    data = ctx.data
    path = ADMIN_USERS
    if user["isAdmin"]:
        if ctx.record.get("siteUser") != ctx.webID:
            return "已有网站管理员权限，未绑定本机记录。请先盘点并补录该账号"
        return "已有网站管理员权限"
    if not apply:
        return "为已验证邮箱对应的用户 #" + ctx.webID + " 开通网站管理员并自动核对"
    if ctx.webID != data.get("webID"):
        raise ValueError("identity changed")
    result = web.request("PATCH", path + "/" + ctx.webID + "/admin", {"isAdmin": True})
    if result["isAdmin"] is not True or result["ok"] is not True:
        raise ValueError("site did not confirm")
    ctx.save("siteUser", ctx.webID)
    # CubeRoot activates email accounts before approval. Check the same
    # verified identity again after the write, without another operator step.
    if not _verified_user(web, ctx)["isAdmin"]:
        raise ValueError("site access not active")
    return "网站管理员已开通并核对，可直接登录"


def departure(web, ctx, target=None):
    user = verified_user(web, ctx)
    if not user["isAdmin"]:
        if target is not None:
            raise ValueError("role changed")
        return None, "已无网站管理员权限"
    if ctx.record.get("siteUser") != ctx.webID:
        raise ValueError("unmanaged website account")
    if target is None:
        return ctx.webID, "撤销已验证邮箱对应用户 #" + ctx.webID + " 的网站管理员，保留个人账号"
    if target != ctx.webID:
        raise ValueError("user changed")
    reply = web.request("PATCH", ADMIN_USERS + "/" + ctx.webID + "/admin", {"isAdmin": False})
    if not reply["ok"] or reply["isAdmin"] or verified_user(web, ctx)["isAdmin"]:
        raise ValueError("role not confirmed")
    return "已撤销网站管理员，保留个人账号和历史记录"
