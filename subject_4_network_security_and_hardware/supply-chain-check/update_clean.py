import json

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


check_for_update()
