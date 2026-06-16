def detect_browser(user_agent: str) -> str:
    ua = user_agent.lower()
    if "edg/" in ua or "edge/" in ua or "msie" in ua or "trident/" in ua:
        return "microsoft"
    if "chrome" in ua and "chromium" not in ua:
        return "chrome"
    if "firefox" in ua:
        return "firefox"
    if "safari" in ua:
        return "safari"
    return "other"


def detect_os(user_agent: str) -> str:
    ua = user_agent.lower()
    if "android" in ua:
        return "Android"
    if "iphone" in ua or "ipad" in ua:
        return "iOS"
    if "windows" in ua:
        return "Windows"
    if "mac" in ua:
        return "macOS"
    if "linux" in ua:
        return "Linux"
    return "Unknown"


def detect_device(user_agent: str) -> str:
    ua = user_agent.lower()
    if "ipad" in ua or ("android" in ua and "mobile" not in ua):
        return "tablet"
    if any(x in ua for x in ["mobile", "iphone", "ipod", "blackberry", "windows phone"]):
        return "mobile"
    if "android" in ua:
        return "mobile"
    return "desktop"
